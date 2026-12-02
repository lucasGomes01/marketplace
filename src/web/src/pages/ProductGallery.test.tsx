import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ProductImage } from '../api/products'
import { renderApp } from '../test/render'
import { resetFakeProducts, sampleProducts } from '../test/products'

const drill = sampleProducts[2]

/** N Fotos com endereços distintos por tamanho, para saber qual Variação a página usa. */
const photos = (count: number): ProductImage[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `foto-${i + 1}`,
    width: 1200 - i * 100,
    height: 900,
    urls: { thumb: `/img/thumb/${i + 1}`, card: `/img/card/${i + 1}`, large: `/img/large/${i + 1}` },
  }))

const openWith = (images: ProductImage[], imageUrls: string[] = []) => {
  resetFakeProducts([{ ...drill, images, imageUrls }])
  return renderApp(`/produtos/${drill.id}`)
}

describe('Galeria do produto', () => {
  it('shows the cover in the large size, described by the product name and with its dimensions', async () => {
    openWith(photos(3))

    const main = await screen.findByRole('img', { name: new RegExp(drill.name) })
    expect(main).toHaveAttribute('src', '/img/large/1')
    expect(main).toHaveAttribute('width', '1200')
    expect(main).toHaveAttribute('height', '900')
  })

  it('switches the large photo when a thumbnail is clicked and marks the active one', async () => {
    const { user } = openWith(photos(3))

    const thumbs = within(await screen.findByRole('list', { name: 'Fotos do produto' })).getAllByRole('button')
    expect(thumbs.map((t) => t.getAttribute('aria-label'))).toEqual(['Foto 1 de 3', 'Foto 2 de 3', 'Foto 3 de 3'])
    expect(thumbs.map((t) => t.querySelector('img')?.getAttribute('src'))).toEqual(['/img/thumb/1', '/img/thumb/2', '/img/thumb/3'])
    expect(thumbs[0]).toHaveAttribute('aria-current', 'true')

    await user.click(screen.getByRole('button', { name: 'Foto 3 de 3' }))

    const main = screen.getByRole('img', { name: new RegExp(drill.name) })
    expect(main).toHaveAttribute('src', '/img/large/3')
    expect(main).toHaveAttribute('width', '1000')
    expect(screen.getByRole('button', { name: 'Foto 3 de 3' })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('button', { name: 'Foto 1 de 3' })).not.toHaveAttribute('aria-current')
  })

  it('moves between thumbnails with the left and right arrow keys', async () => {
    const { user } = openWith(photos(3))
    const main = await screen.findByRole('img', { name: new RegExp(drill.name) })

    await user.click(screen.getByRole('button', { name: 'Foto 1 de 3' }))
    await user.keyboard('{ArrowRight}')

    expect(main).toHaveAttribute('src', '/img/large/2')
    expect(screen.getByRole('button', { name: 'Foto 2 de 3' })).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Foto 2 de 3' })).toHaveAttribute('aria-current', 'true')

    await user.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(main).toHaveAttribute('src', '/img/large/3')
    expect(screen.getByRole('button', { name: 'Foto 3 de 3' })).toHaveFocus()
  })

  it('has no thumbnails when there is a single photo', async () => {
    openWith(photos(1))

    expect(await screen.findByRole('img', { name: new RegExp(drill.name) })).toHaveAttribute('src', '/img/large/1')
    expect(screen.queryByRole('list', { name: 'Fotos do produto' })).not.toBeInTheDocument()
  })

  it('keeps the "Sem foto" placeholder when there is no photo', async () => {
    openWith([])

    await screen.findByRole('heading', { level: 1, name: drill.name })
    expect(screen.queryByRole('img', { name: new RegExp(drill.name) })).not.toBeInTheDocument()
    expect(screen.getByText('Sem foto')).toBeInTheDocument()
  })

  it('falls back to the old image addresses while the product has no photo', async () => {
    openWith([], ['https://cdn.example.com/a.webp', 'https://cdn.example.com/b.webp'])

    expect(await screen.findByRole('img', { name: new RegExp(drill.name) })).toHaveAttribute('src', 'https://cdn.example.com/a.webp')
    expect(screen.getByRole('button', { name: 'Foto 2 de 2' })).toBeInTheDocument()
  })
})
