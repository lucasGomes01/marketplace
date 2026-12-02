import { useRef, useState, type KeyboardEvent } from 'react'
import type { Product } from '../api/products'
import { ProductImage } from './ProductImage'

interface Slide {
  key: string
  large: string
  thumb: string
  width?: number
  height?: number
}

/** As Fotos (Capa primeiro) ou, sem Foto, os endereços antigos de `imageUrls` enquanto a T-032f não os remove. */
function slidesOf(product: Product): Slide[] {
  const photos = product.images ?? []
  if (photos.length > 0) {
    return photos.map((photo) => ({
      key: photo.id,
      large: photo.urls.large,
      thumb: photo.urls.thumb,
      width: photo.width,
      height: photo.height,
    }))
  }
  return (product.imageUrls ?? []).map((url) => ({ key: url, large: url, thumb: url }))
}

/**
 * Galeria da página do produto: a Foto grande (`large`) começando pela Capa e, com 2 ou mais Fotos, miniaturas
 * (`thumb`) para trocar. Sem nada, o espaço "Sem foto".
 */
export function ProductGallery({ product }: { product: Product }) {
  const slides = slidesOf(product)
  const [selected, setSelected] = useState(0)
  const thumbs = useRef<HTMLUListElement>(null)
  const current = slides[Math.min(selected, slides.length - 1)] as Slide | undefined

  /** Setas esquerda/direita trocam a Foto (dando a volta nas pontas) e levam o foco junto. */
  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (step === 0) {
      return
    }
    event.preventDefault()
    const next = (selected + step + slides.length) % slides.length
    setSelected(next)
    thumbs.current?.querySelectorAll('button')[next]?.focus()
  }

  return (
    <div className="gallery">
      <ProductImage
        src={current?.large}
        alt={product.name}
        width={current?.width}
        height={current?.height}
        className="gallery__main"
      />
      {slides.length > 1 ? (
        <ul ref={thumbs} className="gallery__thumbs" aria-label="Fotos do produto" onKeyDown={onKeyDown}>
          {slides.map((slide, index) => (
            <li key={slide.key}>
              <button
                type="button"
                className={`gallery__thumb${index === selected ? ' gallery__thumb--active' : ''}`}
                aria-label={`Foto ${index + 1} de ${slides.length}`}
                aria-current={index === selected ? 'true' : undefined}
                onClick={() => setSelected(index)}
              >
                <ProductImage src={slide.thumb} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
