import { useState, type ChangeEvent } from 'react'
import { ImagePlusIcon } from 'lucide-react'
import { productsApi, type ProductImage } from '../api/products'

type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'sent' } | { kind: 'error' }

/** "Enviar foto" do Rascunho: o arquivo vai direto do navegador para o storage (ADR-009). */
export function PhotoUploadButton({
  productId,
  token,
  onUploaded,
}: {
  productId: string
  token: string
  onUploaded: (photo: ProductImage) => void
}) {
  const [status, setStatus] = useState<Status>({ kind: 'idle' })

  async function send(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) {
      return
    }
    setStatus({ kind: 'sending' })
    try {
      const photo = await productsApi.uploadPhoto(productId, file, token)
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
          Foto enviada!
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
