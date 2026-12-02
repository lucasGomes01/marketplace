import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../test/render'
import { resetFakeProducts, sampleProducts } from '../test/products'
import { sellerUserId } from '../test/tokens'

const drill = sampleProducts[2]
const photo = () => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], 'furadeira.jpg', { type: 'image/jpeg' })

/** Foto do cartão da vitrine (o alt é vazio porque o nome do produto já está ao lado). */
const cardImageOf = (name: string) => {
  const card = screen.getAllByRole('article').find((article) => within(article).queryByRole('heading', { name }))
  return card?.querySelector('img')?.getAttribute('src') ?? null
}

describe('Fotos do produto', () => {
  it('offers "Enviar foto" only to the seller who owns the product', async () => {
    resetFakeProducts([{ ...drill, sellerId: sellerUserId }, { ...sampleProducts[1] }])

    const { unmount } = renderApp(`/produtos/${drill.id}`, { loggedIn: true })
    expect(await screen.findByLabelText('Enviar foto')).toBeInTheDocument()
    unmount()

    renderApp(`/produtos/${sampleProducts[1].id}`, { loggedIn: true })
    await screen.findByRole('heading', { level: 1, name: sampleProducts[1].name })
    expect(screen.queryByLabelText('Enviar foto')).not.toBeInTheDocument()
  })

  it('does not offer it to visitors', async () => {
    resetFakeProducts([{ ...drill, sellerId: sellerUserId }])
    renderApp(`/produtos/${drill.id}`)

    await screen.findByRole('heading', { level: 1, name: drill.name })
    expect(screen.queryByLabelText('Enviar foto')).not.toBeInTheDocument()
  })

  it('sends the photo and the storefront card shows it as the cover', async () => {
    resetFakeProducts([{ ...drill, sellerId: sellerUserId }])
    const { user } = renderApp(`/produtos/${drill.id}`, { loggedIn: true })

    await user.upload(await screen.findByLabelText('Enviar foto'), photo())

    expect(await screen.findByText('Foto enviada! Ela já aparece na vitrine.')).toBeInTheDocument()
    await user.click(within(screen.getByRole('navigation', { name: 'Você está em' })).getByRole('link', { name: 'Início' }))
    await screen.findByRole('heading', { name: drill.name })
    expect(cardImageOf(drill.name)).toBe(`/img/fake/rs:fit:400:400/${drill.id}/1`)
  })

  it('tells when the photo could not be sent', async () => {
    resetFakeProducts([{ ...drill, sellerId: sellerUserId }])
    const { user } = renderApp(`/produtos/${drill.id}`, { loggedIn: true })

    await user.upload(await screen.findByLabelText('Enviar foto'), new File(['x'], 'quebrada.jpg', { type: 'image/jpeg' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível enviar a foto. Tente outra imagem.')
  })

  it('falls back to the old image address when the product has no photo', async () => {
    resetFakeProducts([{ ...drill, imageUrls: ['https://cdn.example.com/furadeira.webp'], images: [] }])
    renderApp('/')

    await screen.findByRole('heading', { name: drill.name })
    expect(cardImageOf(drill.name)).toBe('https://cdn.example.com/furadeira.webp')
  })
})
