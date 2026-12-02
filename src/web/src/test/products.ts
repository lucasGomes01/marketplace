import { http, HttpResponse } from 'msw'
import type { NewProduct, Product, ProductImage } from '../api/products'
import { buyerToken, userIdFromAuthorization } from './tokens'

/** Host do storage falso: as URLs de upload apontam para ele, não para a API. */
const fakeStorage = 'http://storage.test'

/** Envios pedidos na API falsa: o tipo assinado e o que chegou no PUT. */
const uploads = new Map<string, { contentType: string; bytes: Uint8Array | null }>()

/** Produtos da API falsa (mais recente primeiro, como a API real). */
export const sampleProducts: Product[] = [
  {
    id: 'p3-0000-0000-0000-000000000003',
    sellerId: 's1',
    name: 'Trena a laser 40m',
    description: null,
    price: 249,
    currency: 'BRL',
    stock: 0,
    createdAt: '2026-10-13T15:03:00Z',
    category: 'ferramentas',
  },
  {
    id: 'p2-0000-0000-0000-000000000002',
    sellerId: 's1',
    name: 'Jogo de chaves combinadas',
    description: '12 peças, aço cromo-vanádio',
    price: 89.5,
    currency: 'BRL',
    stock: 2,
    createdAt: '2026-10-13T15:02:00Z',
    category: 'ferramentas',
    condition: 'Used',
  },
  {
    id: 'p1-0000-0000-0000-000000000001',
    sellerId: 's1',
    name: 'Furadeira de impacto 700W',
    description: 'Com maleta e 3 brocas',
    price: 199.9,
    currency: 'BRL',
    stock: 5,
    createdAt: '2026-10-13T15:01:00Z',
    category: 'ferramentas',
    brand: 'Bosch',
    condition: 'New',
    imageUrls: [],
    originalPrice: 249.9,
    freeShipping: true,
    warrantyMonths: 12,
    weightGrams: 1800,
    lengthCm: 30,
    widthCm: 25,
    heightCm: 10,
    attributes: [{ name: 'Voltagem', value: '220V' }],
  },
]

let products: Product[] = []

export function resetFakeProducts(items: Product[] = sampleProducts) {
  products = items.map((p) => ({ ...p }))
  uploads.clear()
}
resetFakeProducts()

/** N produtos genéricos, para testar paginação. */
export const manyProducts = (count: number): Product[] =>
  Array.from({ length: count }, (_, i) => ({
    ...sampleProducts[2],
    id: `gen-${i + 1}`,
    name: `Produto ${i + 1}`,
  }))

/** Sem status, o produto de exemplo conta como Publicado. */
const isPublished = (product: Product) => (product.status ?? 'Published') === 'Published'

const notFound = () =>
  HttpResponse.json({ status: 404, title: 'Product not found.', code: 'product.not_found' }, { status: 404 })

const notDraft = () =>
  HttpResponse.json({ status: 409, title: 'Only a draft can be changed this way.', code: 'product.not_draft' }, { status: 409 })

/** Produto atual da API falsa (o carrinho falso consulta aqui, como o Cart real consulta o Catalog). */
export const findFakeProduct = (id: string) => products.find((p) => p.id === id)

export const productHandlers = [
  http.get('/api/products', ({ request }) => {
    const url = new URL(request.url)
    const page = Number(url.searchParams.get('page') ?? 1)
    const pageSize = Number(url.searchParams.get('pageSize') ?? 20)
    const q = url.searchParams.get('q')?.toLowerCase()
    const category = url.searchParams.get('category')
    const condition = url.searchParams.get('condition')
    const minPrice = url.searchParams.get('minPrice')
    const maxPrice = url.searchParams.get('maxPrice')
    const freeShipping = url.searchParams.get('freeShipping') === 'true'
    const sort = url.searchParams.get('sort')

    const matching = products.filter(
      (p) =>
        isPublished(p) &&
        (!q || p.name.toLowerCase().includes(q) || (p.brand ?? '').toLowerCase().includes(q)) &&
        (!category || (p.category ?? 'outros') === category) &&
        (!condition || (p.condition ?? 'New') === condition) &&
        (minPrice === null || p.price >= Number(minPrice)) &&
        (maxPrice === null || p.price <= Number(maxPrice)) &&
        (!freeShipping || p.freeShipping === true),
    )
    if (sort === 'price_asc') matching.sort((a, b) => a.price - b.price)
    if (sort === 'price_desc') matching.sort((a, b) => b.price - a.price)
    if (sort === 'name') matching.sort((a, b) => a.name.localeCompare(b.name))

    const items = matching.slice((page - 1) * pageSize, page * pageSize)
    return HttpResponse.json({ items, page, pageSize, totalCount: matching.length })
  }),

  http.get('/api/products/:id', ({ request, params }) => {
    const product = products.find((p) => p.id === params.id)
    // Rascunho: só o dono vê; para os outros (inclusive sem token) é 404, como na API real.
    const visible =
      product && (isPublished(product) || product.sellerId === userIdFromAuthorization(request.headers.get('Authorization')))
    return visible ? HttpResponse.json(product) : notFound()
  }),

  http.post('/api/products/:id/publish', ({ request, params }) => {
    const userId = userIdFromAuthorization(request.headers.get('Authorization'))
    if (!userId) {
      return new HttpResponse(null, { status: 401 })
    }
    const product = products.find((p) => p.id === params.id)
    if (!product || product.sellerId !== userId) {
      return notFound()
    }
    if (isPublished(product)) {
      return notDraft()
    }
    if (!product.images?.length) {
      return HttpResponse.json(
        { status: 422, title: 'Add at least one photo before publishing.', code: 'product.photo_required' },
        { status: 422 },
      )
    }
    product.status = 'Published'
    return HttpResponse.json(product)
  }),

  http.post('/api/products', async ({ request }) => {
    const auth = request.headers.get('Authorization')
    if (!auth) {
      return new HttpResponse(null, { status: 401 })
    }
    if (auth === `Bearer ${buyerToken}`) {
      return new HttpResponse(null, { status: 403 })
    }
    const body = (await request.json()) as NewProduct
    const product: Product = {
      ...body,
      id: `new-${products.length + 1}`,
      sellerId: userIdFromAuthorization(auth) ?? 's1',
      status: 'Draft',
      name: body.name.trim(),
      description: body.description?.trim() || null,
      currency: 'BRL',
      createdAt: new Date().toISOString(),
      category: body.category ?? 'outros',
      condition: body.condition ?? 'New',
      imageUrls: body.imageUrls ?? [],
      attributes: body.attributes ?? [],
      freeShipping: body.freeShipping ?? false,
    }
    products.unshift(product)
    return HttpResponse.json(product, { status: 201 })
  }),

  // Fotos (ADR-009): pedir a URL, PUT direto no storage falso e confirmar.
  http.post('/api/products/:id/photos/uploads', async ({ request, params }) => {
    const product = products.find((p) => p.id === params.id)
    const userId = userIdFromAuthorization(request.headers.get('Authorization'))
    if (!userId) {
      return new HttpResponse(null, { status: 401 })
    }
    if (!product || product.sellerId !== userId) {
      return notFound()
    }
    if (isPublished(product)) {
      return notDraft() // Fotos só mudam no Rascunho
    }
    const { contentType } = (await request.json()) as { contentType: string }
    const uploadId = `up-${uploads.size + 1}`
    uploads.set(uploadId, { contentType, bytes: null })
    return HttpResponse.json({ uploadId, uploadUrl: `${fakeStorage}/media/tmp/${product.id}/${uploadId}` })
  }),

  http.put(`${fakeStorage}/media/tmp/:productId/:uploadId`, async ({ request, params }) => {
    const upload = uploads.get(String(params.uploadId))
    // A assinatura amarra o Content-Type: outro tipo dá 403, como no S3.
    if (!upload || request.headers.get('Content-Type') !== upload.contentType) {
      return new HttpResponse(null, { status: 403 })
    }
    upload.bytes = new Uint8Array(await request.arrayBuffer())
    return new HttpResponse(null, { status: 200 })
  }),

  http.post('/api/products/:id/photos', async ({ request, params }) => {
    const product = products.find((p) => p.id === params.id)
    if (!product || product.sellerId !== userIdFromAuthorization(request.headers.get('Authorization'))) {
      return notFound()
    }
    if (isPublished(product)) {
      return notDraft()
    }
    const { uploadId } = (await request.json()) as { uploadId: string }
    const bytes = uploads.get(uploadId)?.bytes
    const isJpeg = bytes && bytes[0] === 0xff && bytes[1] === 0xd8
    if (!isJpeg) {
      return HttpResponse.json(
        { status: 422, title: 'The file is not a supported image.', code: 'photo.not_an_image' },
        { status: 422 },
      )
    }
    const n = (product.images?.length ?? 0) + 1
    const image: ProductImage = {
      id: `img-${n}`,
      width: 1200,
      height: 900,
      urls: Object.fromEntries(
        (['thumb', 'card', 'large'] as const).map((variation, i) => {
          const size = [160, 400, 1200][i]
          return [variation, `/img/fake/rs:fit:${size}:${size}/${product.id}/${n}`]
        }),
      ) as ProductImage['urls'],
    }
    product.images = [...(product.images ?? []), image]
    return HttpResponse.json(image)
  }),
]
