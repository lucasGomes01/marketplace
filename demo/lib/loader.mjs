// Carregador: transforma demo/catalogo.json no plano da semente (puro, sem rede).
// É o único ponto que muda quando as fases C (upload de fotos) e D (Categorias e Atributos) chegarem.

/** Os 14 códigos de categoria que o Catalog aceita hoje (`ProductCategories.All`). Até a fase D, Departamento = código. */
export const CATEGORY_CODES = new Set([
  'eletronicos', 'informatica', 'celulares', 'casa', 'eletrodomesticos', 'moda', 'beleza',
  'esportes', 'ferramentas', 'brinquedos', 'livros', 'automotivo', 'pet', 'outros',
])

export function buildPlan(catalog) {
  const slugs = new Set(catalog.stores.map((store) => store.slug))
  for (const product of catalog.products) {
    if (!slugs.has(product.store)) {
      throw new Error(`Produto "${product.name}": Loja "${product.store}" não existe em stores[].`)
    }
  }

  const sellers = catalog.stores.map((store) => ({
    email: store.email,
    name: store.name,
    password: catalog.password,
    products: catalog.products
      .filter((product) => product.store === store.slug)
      .map((product) => toProductPayload(product, catalog.attributes ?? {})),
  }))
  const buyers = (catalog.buyers ?? []).map((buyer) => ({
    email: buyer.email,
    name: buyer.name,
    password: catalog.password,
  }))
  return { sellers, buyers, orders: toOrders(catalog) }
}

/** Etapas em que um envio pode parar (o seed avança até lá). */
export const SHIPMENT_STATUSES = ['AwaitingPicking', 'Picked', 'Packed', 'Shipped', 'Delivered']

/**
 * Pedidos do arquivo → pedidos do plano: sku → produto e Loja (email do vendedor), estado final por envio.
 * Pedido com `rejectedBy` é o recusado determinístico: o comprador dele põe os itens no carrinho, o pedido
 * `rejectedBy` leva a última unidade e só então ele finaliza.
 */
function toOrders(catalog) {
  const storeEmail = new Map(catalog.stores.map((store) => [store.slug, store.email]))
  const bySku = new Map(catalog.products.map((product) => [product.sku, product]))
  const buyers = new Set((catalog.buyers ?? []).map((buyer) => buyer.email))
  const source = catalog.orders ?? []
  const byId = new Map(source.map((order) => [order.id, order]))

  return source.map((order) => {
    const fail = (message) => { throw new Error(`Pedido "${order.id}": ${message}`) }
    if (!buyers.has(order.buyer)) {
      fail(`comprador "${order.buyer}" não existe em buyers[].`)
    }
    const items = order.items.map(({ sku, quantity }) => {
      const product = bySku.get(sku) ?? fail(`sku "${sku}" não existe em products[].`)
      return { sku, productName: product.name, seller: storeEmail.get(product.store), quantity }
    })

    if (order.rejectedBy !== undefined) {
      checkRejected(order, byId.get(order.rejectedBy), source, bySku, fail)
      return { id: order.id, buyer: order.buyer, status: 'Rejected', rejectedBy: order.rejectedBy, items, shipments: [] }
    }

    const stores = new Set(order.items.map(({ sku }) => bySku.get(sku).store))
    const states = order.shipments ?? {}
    for (const slug of stores) {
      if (!(slug in states)) {
        fail(`falta o estado final do envio da Loja "${slug}".`)
      }
    }
    const shipments = Object.entries(states).map(([slug, status]) => {
      if (!stores.has(slug)) {
        fail(`envio da Loja "${slug}", que não tem itens no pedido.`)
      }
      if (!SHIPMENT_STATUSES.includes(status)) {
        fail(`estado de envio "${status}" não é um de ${SHIPMENT_STATUSES.join(', ')}.`)
      }
      return { seller: storeEmail.get(slug), status }
    })
    return { id: order.id, buyer: order.buyer, status: 'Confirmed', items, shipments }
  })
}

/** O recusado só sai igual toda vez se o pedido que ele perde é de outro comprador e esgota cada produto dele. */
function checkRejected(order, winner, orders, bySku, fail) {
  if (!winner || winner.rejectedBy !== undefined) {
    fail(`rejectedBy "${order.rejectedBy}" precisa ser um pedido confirmado do arquivo.`)
  }
  if (winner.buyer === order.buyer) {
    fail(`rejectedBy "${order.rejectedBy}" precisa ser de outro comprador.`)
  }
  for (const { sku } of order.items) {
    if (!winner.items.some((item) => item.sku === sku)) {
      fail(`o pedido "${winner.id}" não compra o sku "${sku}".`)
    }
    const sold = orders
      .filter((other) => other.rejectedBy === undefined)
      .flatMap((other) => other.items)
      .filter((item) => item.sku === sku)
      .reduce((total, item) => total + item.quantity, 0)
    if (sold !== bySku.get(sku).stock) {
      fail(`os pedidos confirmados compram ${sold} de "${sku}", mas o estoque é ${bySku.get(sku).stock}: ` +
        'precisam esgotar o produto para o recusado ser determinístico.')
    }
  }
}

/** Um produto do arquivo → corpo do `POST /api/products` de hoje. */
function toProductPayload(product, attributes) {
  if (!CATEGORY_CODES.has(product.department)) {
    throw new Error(`Produto "${product.name}": Departamento "${product.department}" não é um dos 14 códigos atuais.`)
  }
  const dimensions = product.dimensionsCm ?? {}
  return compact({
    name: product.name,
    description: product.description,
    price: product.price,
    currency: 'BRL',
    stock: product.stock,
    category: product.department,
    brand: product.brand,
    sku: product.sku,
    condition: product.condition,
    imageUrls: (product.photos ?? []).map((file) => `/demo/fotos/${file}`),
    originalPrice: product.originalPrice,
    weightGrams: product.weightGrams,
    lengthCm: dimensions.length,
    widthCm: dimensions.width,
    heightCm: dimensions.height,
    warrantyMonths: product.warrantyMonths,
    freeShipping: product.freeShipping,
    attributes: [...toAttributes(product, attributes), ...(product.otherSpecs ?? [])],
  })
}

/** Especificações tipadas → ficha livre de hoje: "Memória RAM" = "8 GB". */
function toAttributes(product, attributes) {
  return Object.entries(product.specs ?? {}).map(([code, value]) => {
    const attribute = attributes[code]
    if (!attribute) {
      throw new Error(`Produto "${product.name}": Atributo "${code}" não existe em attributes.`)
    }
    return { name: attribute.name, value: formatValue(attribute, value) }
  })
}

function formatValue(attribute, value) {
  switch (attribute.type) {
    case 'Boolean':
      return value ? 'Sim' : 'Não'
    case 'Number': {
      const number = String(value).replace('.', ',')
      return attribute.unit ? `${number} ${attribute.unit}` : number
    }
    case 'Options':
      return value.join(', ')
    default:
      return String(value)
  }
}

function compact(object) {
  return Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined))
}
