import { ApiError, apiFetch } from './client'

export type ProductCondition = 'New' | 'Used' | 'Refurbished'

/** Rascunho (só o dono vê) ou Publicado (à venda). */
export type ProductStatus = 'Draft' | 'Published'

export interface ProductAttribute {
  name: string
  value: string
}

/** Foto do produto, com as Variações servidas pelo gateway em /img/... (thumb 160, card 400, large 1200 px). */
export interface ProductImage {
  id: string
  width: number
  height: number
  urls: { thumb: string; card: string; large: string }
}

export interface PhotoUpload {
  uploadId: string
  uploadUrl: string
}

export interface Product {
  id: string
  sellerId: string
  name: string
  description: string | null
  price: number
  currency: string
  stock: number
  createdAt: string
  /** Sem o campo, conta como Publicado (só o dono recebe Rascunhos). */
  status?: ProductStatus
  // Detalhes do anúncio (T-028). Opcionais no tipo: a página funciona com um produto só com o essencial.
  category?: string
  brand?: string | null
  sku?: string | null
  condition?: ProductCondition
  imageUrls?: string[]
  /** Fotos enviadas pelo vendedor; a primeira é a Capa. */
  images?: ProductImage[]
  originalPrice?: number | null
  weightGrams?: number | null
  lengthCm?: number | null
  widthCm?: number | null
  heightCm?: number | null
  warrantyMonths?: number | null
  freeShipping?: boolean
  attributes?: ProductAttribute[]
}

export interface Page<T> {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
}

export interface NewProduct {
  name: string
  description?: string
  price: number
  stock: number
  category?: string
  brand?: string
  sku?: string
  condition?: ProductCondition
  imageUrls?: string[]
  originalPrice?: number
  weightGrams?: number
  lengthCm?: number
  widthCm?: number
  heightCm?: number
  warrantyMonths?: number
  freeShipping?: boolean
  attributes?: ProductAttribute[]
}

export type ProductSort = 'newest' | 'price_asc' | 'price_desc' | 'name'

export interface ProductFilter {
  search?: string
  category?: string
  condition?: ProductCondition
  minPrice?: number
  maxPrice?: number
  freeShipping?: boolean
  sort?: ProductSort
}

function listQuery(page: number, pageSize: number, filter: ProductFilter): string {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
  if (filter.search) params.set('q', filter.search)
  if (filter.category) params.set('category', filter.category)
  if (filter.condition) params.set('condition', filter.condition)
  if (filter.minPrice !== undefined) params.set('minPrice', String(filter.minPrice))
  if (filter.maxPrice !== undefined) params.set('maxPrice', String(filter.maxPrice))
  if (filter.freeShipping) params.set('freeShipping', 'true')
  if (filter.sort && filter.sort !== 'newest') params.set('sort', filter.sort)
  return params.toString()
}

export const productsApi = {
  list: (page: number, pageSize: number, signal?: AbortSignal, filter: ProductFilter = {}) =>
    apiFetch<Page<Product>>(`/api/products?${listQuery(page, pageSize, filter)}`, { signal }),

  /** Com o token do dono, também devolve o Rascunho dele; para os outros, Rascunho é 404. */
  get: (id: string, signal?: AbortSignal, token?: string | null) =>
    apiFetch<Product>(`/api/products/${encodeURIComponent(id)}`, { signal, token }),

  /** Cria o produto como Rascunho. */
  create: (product: NewProduct, token: string) =>
    apiFetch<Product>('/api/products', { method: 'POST', body: product, token }),

  /** Põe o Rascunho à venda (precisa de ao menos uma Foto). */
  publish: (id: string, token: string) =>
    apiFetch<Product>(`/api/products/${encodeURIComponent(id)}/publish`, { method: 'POST', token }),

  /**
   * Envia uma Foto: pede a URL assinada, faz o PUT do arquivo direto no storage (não passa pela API) e confirma.
   */
  uploadPhoto: async (productId: string, file: File, token: string): Promise<ProductImage> => {
    const path = `/api/products/${encodeURIComponent(productId)}/photos`
    const upload = await apiFetch<PhotoUpload>(`${path}/uploads`, {
      method: 'POST',
      body: { contentType: file.type, size: file.size },
      token,
    })
    const stored = await fetch(upload.uploadUrl, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file })
    if (!stored.ok) {
      throw new ApiError(stored.status, 'Upload failed.')
    }
    return apiFetch<ProductImage>(path, { method: 'POST', body: { uploadId: upload.uploadId }, token })
  },
}

/** Foto do cartão da vitrine: a Capa no tamanho `card` ou, sem Foto, o primeiro endereço antigo. */
export function coverUrl(product: Pick<Product, 'images' | 'imageUrls'>): string | undefined {
  return product.images?.[0]?.urls.card ?? product.imageUrls?.[0]
}

/** Texto do estoque para quem compra. */
export function stockLabel(stock: number): string {
  if (stock <= 0) {
    return 'Esgotado'
  }
  if (stock === 1) {
    return 'Última unidade'
  }
  if (stock <= 3) {
    return `Últimas ${stock} unidades`
  }
  return `${stock} em estoque`
}

/** Percentual de desconto arredondado (ex.: 20), ou null quando não há preço "de" maior que o preço. */
export function discountPercent(product: Pick<Product, 'price' | 'originalPrice'>): number | null {
  const original = product.originalPrice
  if (!original || original <= product.price) {
    return null
  }
  const percent = Math.round((1 - product.price / original) * 100)
  return percent > 0 ? percent : null
}
