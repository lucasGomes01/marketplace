import { useState } from 'react'
import { ImageIcon } from 'lucide-react'

/**
 * Foto do produto ou, sem foto (ou se o endereço falhar), um espaço neutro com "Sem foto".
 * O alt fica vazio quando o nome já aparece ao lado (cartão, carrinho).
 */
export function ProductImage({
  src,
  alt = '',
  className,
  width,
  height,
}: {
  src?: string
  alt?: string
  className?: string
  /** Tamanho original da Foto: reserva a proporção antes de carregar, para a página não pular. */
  width?: number
  height?: number
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const classes = `product-image${className ? ` ${className}` : ''}`

  if (!src || failedSrc === src) {
    return (
      <div className={`${classes} product-image--placeholder`} aria-hidden="true">
        <ImageIcon size={28} />
        <span>Sem foto</span>
      </div>
    )
  }
  return (
    <div className={classes}>
      <img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" onError={() => setFailedSrc(src)} />
    </div>
  )
}
