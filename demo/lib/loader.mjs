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

  const tree = catalog.departments ? indexTree(catalog.departments) : null
  for (const product of catalog.products) {
    if (tree) {
      checkAgainstTree(product, tree, catalog.attributes ?? {})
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

/** Departamento › Categoria (formato da semente da T-029) → slug da Categoria → { departamento, códigos de Atributo }. */
function indexTree(departments) {
  const categories = new Map()
  for (const department of departments) {
    for (const category of department.categories) {
      const links = [...(department.attributes ?? []), ...(category.attributes ?? [])]
      categories.set(category.slug, {
        department: department.slug,
        attributes: new Set(links.map((link) => link.code)),
        required: links.filter((link) => link.required).map((link) => link.code),
      })
    }
  }
  return categories
}

function checkAgainstTree(product, tree, attributes) {
  const category = tree.get(product.category)
  if (!category || category.department !== product.department) {
    throw new Error(`Produto "${product.name}": Categoria "${product.category}" não existe no Departamento "${product.department}".`)
  }
  for (const code of Object.keys(product.specs ?? {})) {
    if (!category.attributes.has(code)) {
      throw new Error(`Produto "${product.name}": Atributo "${code}" não é da Categoria "${product.category}" nem do Departamento.`)
    }
    const problem = attributes[code] && valueProblem(attributes[code], product.specs[code])
    if (problem) {
      throw new Error(`Produto "${product.name}": Atributo "${code}" ${problem}.`)
    }
  }
  for (const code of category.required) {
    if (product.specs?.[code] === undefined) {
      throw new Error(`Produto "${product.name}": Atributo obrigatório "${code}" ausente.`)
    }
  }
}

/** O que há de errado com o valor para o tipo do Atributo (como o `AttributeSchema` da T-029 vai cobrar), ou null. */
function valueProblem(attribute, value) {
  const options = attribute.options ?? []
  switch (attribute.type) {
    case 'Number':
      return Number.isFinite(value) ? null : 'espera um número'
    case 'Boolean':
      return typeof value === 'boolean' ? null : 'espera true/false'
    case 'Text':
      return typeof value === 'string' && value.trim() ? null : 'espera um texto'
    case 'Option':
      return options.includes(value) ? null : `espera uma das opções: ${options.join(' | ')}`
    case 'Options':
      return Array.isArray(value) && value.length > 0 && value.every((item) => options.includes(item))
        ? null
        : `espera uma lista de opções entre: ${options.join(' | ')}`
    default:
      return `tem tipo desconhecido "${attribute.type}"`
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
