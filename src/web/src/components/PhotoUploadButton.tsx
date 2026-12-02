import { useState, type ChangeEvent } from 'react'
import { ImagePlusIcon } from 'lucide-react'
import { productsApi, type Product, type ProductImage } from '../api/products'
import { useAuth } from '../auth/context'

type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'sent' } | { kind: 'error' }

/**
 * "Enviar foto" para o vendedor dono do produto: o arquivo vai direto do navegador para o storage (ADR-009).
 * Para os outros, não aparece.
 */
export function PhotoUploadButton({ product, onUploaded }: { product: Product; onUploaded: (photo: ProductImage) => void }) {
  const { state } = useAuth()
  const [status, setStatus] = useState<Status>({ kind: 'idle' })

  if (state.status !== 'authenticated' || state.user.id !== product.sellerId) {
    return null
  }
  const { token } = state

  async function send(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) {
      return
    }
    setStatus({ kind: 'sending' })
    try {
      const photo = await productsApi.uploadPhoto(product.id, file, token)
      setStatus({ kind: 'sent' })
      onUploaded(photo)
    } catch {
      setStatus({ kind: 'error' })
    } finally {
      input.value = '' // permite escolher o mesmo arquivo de novo
    }
  }

  return (
    <div className="photo-upload">
      <label className="button button--secondary">
        <ImagePlusIcon size={18} aria-hidden="true" />
        Enviar foto
        <input
          type="file"
          className="sr-only"
          accept="image/jpeg,image/png,image/webp"
          disabled={status.kind === 'sending'}
          onChange={send}
        />
      </label>
      {status.kind === 'sending' ? (
        <p className="muted" role="status">
          Enviando foto…
        </p>
      ) : null}
      {status.kind === 'sent' ? (
        <p className="alert alert--success" role="status">
          Foto enviada! Ela já aparece na vitrine.
        </p>
      ) : null}
      {status.kind === 'error' ? (
        <p className="alert alert--error" role="alert">
          Não foi possível enviar a foto. Tente outra imagem.
        </p>
      ) : null}
    </div>
  )
}
