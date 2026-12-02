import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../test/render'
import { findFakeProduct, resetFakeProducts, sampleProducts } from '../test/products'
import { sellerUserId } from '../test/tokens'

const drill = sampleProducts[2]
/** Rascunho do vendedor logado, ainda sem Foto. */
const draft = { ...drill, sellerId: sellerUserId, status: 'Draft' as const, images: [] }
const photo = () => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], 'furadeira.jpg', { type: 'image/jpeg' })

/** Foto do cartão da vitrine (o alt é vazio porque o nome do produto já está ao lado). */
const cardImageOf = (name: string) => {
  const card = screen.getAllByRole('article').find((article) => within(article).queryByRole('heading', { name }))
  return card?.querySelector('img')?.getAttribute('src') ?? null
}

describe('Fotos do Rascunho', () => {
  it('keeps "Publicar" off until the draft has a photo', async () => {
    resetFakeProducts([draft])
    const { user } = renderApp(`/vender/${drill.id}/fotos`, { loggedIn: true })

    expect(await screen.findByRole('heading', { level: 1, name: 'Fotos do produto' })).toBeInTheDocument()
    expect(screen.getByText(drill.name)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Publicar' })).toBeDisabled()

    await user.upload(screen.getByLabelText('Enviar foto'), photo())

    expect(await screen.findByRole('img', { name: 'Foto 1' })).toHaveAttribute('src', `/img/fake/rs:fit:160:160/${drill.id}/1`)
    expect(screen.getByRole('button', { name: 'Publicar' })).toBeEnabled()
  })

  it('tells when the photo could not be sent', async () => {
    resetFakeProducts([draft])
    const { user } = renderApp(`/vender/${drill.id}/fotos`, { loggedIn: true })

    await user.upload(await screen.findByLabelText('Enviar foto'), new File(['x'], 'quebrada.jpg', { type: 'image/jpeg' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível enviar a foto. Tente outra imagem.')
    expect(screen.getByRole('button', { name: 'Publicar' })).toBeDisabled()
  })

  it('publishes and shows the product page, with the cover on the storefront card', async () => {
    resetFakeProducts([draft])
    const { user } = renderApp(`/vender/${drill.id}/fotos`, { loggedIn: true })

    await user.upload(await screen.findByLabelText('Enviar foto'), photo())
    await screen.findByRole('img', { name: 'Foto 1' })
    await user.click(screen.getByRole('button', { name: 'Publicar' }))

    expect(await screen.findByRole('heading', { level: 1, name: drill.name })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Produto publicado!')
    expect(findFakeProduct(drill.id)?.status).toBe('Published')
    await user.click(within(screen.getByRole('navigation', { name: 'Você está em' })).getByRole('link', { name: 'Início' }))
    await screen.findByRole('heading', { name: drill.name })
    expect(cardImageOf(drill.name)).toBe(`/img/fake/rs:fit:400:400/${drill.id}/1`)
  })

  it('does not list the draft on the storefront', async () => {
    resetFakeProducts([draft, { ...sampleProducts[1] }])
    renderApp('/')

    await screen.findByRole('heading', { name: sampleProducts[1].name })
    expect(screen.queryByRole('heading', { name: drill.name })).not.toBeInTheDocument()
  })

  it('no longer offers "Enviar foto" on the product page', async () => {
    resetFakeProducts([{ ...drill, sellerId: sellerUserId }])
    renderApp(`/produtos/${drill.id}`, { loggedIn: true })

    await screen.findByRole('heading', { level: 1, name: drill.name })
    expect(screen.queryByLabelText('Enviar foto')).not.toBeInTheDocument()
  })

  it('falls back to the old image address when the product has no photo', async () => {
    resetFakeProducts([{ ...drill, imageUrls: ['https://cdn.example.com/furadeira.webp'], images: [] }])
    renderApp('/')

    await screen.findByRole('heading', { name: drill.name })
    expect(cardImageOf(drill.name)).toBe('https://cdn.example.com/furadeira.webp')
  })
})
