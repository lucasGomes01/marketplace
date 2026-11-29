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
  return { sellers }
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
