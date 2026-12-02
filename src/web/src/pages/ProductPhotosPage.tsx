import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError } from '../api/client'
import { productsApi, type Product } from '../api/products'
import { useAuth } from '../auth/context'
import { PhotoUploadButton } from '../components/PhotoUploadButton'

type Load = { status: 'loading' } | { status: 'not-found' } | { status: 'error' } | { status: 'ready'; product: Product }

/**
 * Segundo passo do anúncio: o Seller envia as Fotos do Rascunho e o publica. Publicar fica desligado sem Foto.
 */
export function ProductPhotosPage() {
  const { id = '' } = useParams()
  const { state } = useAuth()
  const navigate = useNavigate()
  const token = state.status === 'authenticated' ? state.token : null
  // Guarda de qual produto é o resultado: se não for o atual, está carregando.
  const [result, setResult] = useState<{ id: string; load: Load } | null>(null)
  const [publishing, setPublishing] = useState(false)
  const [publishError, setPublishError] = useState<string | null>(null)
  const load: Load = result?.id === id ? result.load : { status: 'loading' }

  useEffect(() => {
    if (!token) {
      return
    }
    const controller = new AbortController()
    productsApi
      .get(id, controller.signal, token)
      .then((product) => setResult({ id, load: { status: 'ready', product } }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return
        }
        const notFound = error instanceof ApiError && error.status === 404
        setResult({ id, load: notFound ? { status: 'not-found' } : { status: 'error' } })
      })
    return () => controller.abort()
  }, [id, token])

  if (!token) {
    return null
  }
  if (load.status === 'loading') {
    return (
      <p className="muted" role="status">
        Carregando…
      </p>
    )
  }
  if (load.status !== 'ready') {
    return (
      <section className="panel">
        <h1>{load.status === 'not-found' ? 'Produto não encontrado' : 'Não foi possível carregar o produto'}</h1>
        <Link to="/vender/novo">Anunciar um produto</Link>
      </section>
    )
  }

  const { product } = load
  const images = product.images ?? []
  const published = product.status === 'Published'

  async function publish() {
    setPublishing(true)
    setPublishError(null)
    try {
      await productsApi.publish(product.id, token!)
      navigate(`/produtos/${product.id}`, { state: { published: true } })
    } catch {
      setPublishError('Não foi possível publicar agora. Confira se o produto tem ao menos uma foto e tente de novo.')
      setPublishing(false)
    }
  }

  return (
    <section className="panel product-photos">
      <h1>Fotos do produto</h1>
      <p className="product-photos__name">{product.name}</p>
      {published ? (
        <p className="muted">
          Este produto já está à venda. <Link to={`/produtos/${product.id}`}>Ver na vitrine</Link>
        </p>
      ) : (
        <p className="muted">Envie ao menos uma foto. A primeira vira a capa do anúncio na vitrine.</p>
      )}

      {images.length > 0 ? (
        <ul className="product-photos__list">
          {images.map((image, index) => (
            <li key={image.id}>
              <img src={image.urls.thumb} alt={`Foto ${index + 1}`} width={160} height={160} />
            </li>
          ))}
        </ul>
      ) : null}

      {published ? null : (
        <>
          <PhotoUploadButton
            productId={product.id}
            token={token}
            onUploaded={(photo) => setResult({ id, load: { status: 'ready', product: { ...product, images: [...images, photo] } } })}
          />
          {publishError ? (
            <p className="alert alert--error" role="alert">
              {publishError}
            </p>
          ) : null}
          <button type="button" className="button button--primary button--large product-photos__publish" disabled={images.length === 0 || publishing} onClick={publish}>
            {publishing ? 'Publicando…' : 'Publicar'}
          </button>
        </>
      )}
    </section>
  )
}
