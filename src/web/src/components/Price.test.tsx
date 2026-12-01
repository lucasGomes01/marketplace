import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { cartItem, seedFakeCart } from '../test/cart'
import { sampleProducts } from '../test/products'
import { renderApp } from '../test/render'
import { buyerUserId } from '../test/tokens'

// Os números de largura fixa da classe .price são conferidos como dados do CSS em src/theme/tokens.test.ts;
// aqui, o que a pessoa vê: os preços continuam aparecendo, em reais, onde ela compra.

/** "R$ 199,90", com o espaço (às vezes inseparável) que o Intl põe depois do símbolo. */
const reais = (formatted: string) => new RegExp(`R\\$\\s${formatted.replace('.', '\\.')}`)

describe('Prices', () => {
  it('show on the storefront cards', async () => {
    renderApp('/')
    const card = (await screen.findByRole('heading', { name: 'Trena a laser 40m' })).closest('article')!

    expect(within(card).getByText(reais('249,00'))).toBeInTheDocument()
  })

  it('show on the product page, with the original price of a discount', async () => {
    renderApp(`/produtos/${sampleProducts[2].id}`)
    await screen.findByRole('heading', { level: 1, name: 'Furadeira de impacto 700W' })

    expect(screen.getAllByText(reais('199,90')).length).toBeGreaterThan(0)
    expect(screen.getAllByText(reais('249,90')).length).toBeGreaterThan(0)
  })

  it('show in the cart, with the total', async () => {
    // 2 × R$ 199,90 + 1 × R$ 89,50 = R$ 489,30
    seedFakeCart(buyerUserId, [cartItem(sampleProducts[2], 2), cartItem(sampleProducts[1], 1)])
    renderApp('/carrinho', { loggedIn: 'buyer' })
    await screen.findByRole('heading', { name: 'Carrinho' })

    expect(screen.getAllByText(reais('89,50')).length).toBeGreaterThan(0)
    expect(screen.getAllByText(reais('489,30')).length).toBeGreaterThan(0)
  })
})
