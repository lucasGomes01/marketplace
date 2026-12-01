import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../test/render'
import { sampleProducts } from '../test/products'

const header = () => screen.getByRole('banner')

/** Um ícone é decorativo quando ele ou algo acima dele está escondido do leitor de tela. */
const visibleToScreenReaders = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('svg')).filter((svg) => !svg.closest('[aria-hidden="true"]'))

describe('Ícones', () => {
  it('names the icon-only header links and buttons (account, cart, search)', async () => {
    renderApp('/', { loggedIn: true })

    const account = await within(header()).findByRole('link', { name: /^Minha conta/ })
    expect(account).toHaveAttribute('href', '/minha-conta')
    expect(within(header()).getByRole('link', { name: 'Carrinho (0)' })).toHaveAttribute('href', '/carrinho')
    expect(within(header()).getByRole('button', { name: 'Buscar' })).toBeInTheDocument()
  })

  it('hides decorative icons from screen readers on the storefront and the product page', async () => {
    const { container, unmount } = renderApp('/', { loggedIn: true })
    await screen.findByRole('heading', { name: 'Trena a laser 40m' })
    expect(container.querySelectorAll('svg').length).toBeGreaterThan(0)
    expect(visibleToScreenReaders(container)).toEqual([])
    unmount()

    const product = renderApp(`/produtos/${sampleProducts[2].id}`)
    await screen.findByRole('heading', { level: 1, name: sampleProducts[2].name })
    expect(visibleToScreenReaders(product.container)).toEqual([])
  })

  it('hides decorative icons on the listing form, whose icon-only buttons keep their names', async () => {
    const { container, user } = renderApp('/vender/novo', { loggedIn: true })

    await user.click(await screen.findByRole('button', { name: 'Adicionar foto' }))
    await user.click(screen.getByRole('button', { name: 'Adicionar característica' }))

    expect(screen.getByRole('button', { name: 'Remover foto 2' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remover característica 1' })).toBeInTheDocument()
    expect(visibleToScreenReaders(container)).toEqual([])
  })
})
