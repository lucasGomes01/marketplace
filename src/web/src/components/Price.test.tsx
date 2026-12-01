/// <reference types="node" />
import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { cartItem, seedFakeCart } from '../test/cart'
import { sampleProducts } from '../test/products'
import { renderApp } from '../test/render'
import { buyerUserId } from '../test/tokens'

/** Elementos cujo texto próprio (não o dos filhos) é um valor em reais. */
function priceElements(container: HTMLElement): Element[] {
  return Array.from(container.querySelectorAll('*')).filter((el) =>
    Array.from(el.childNodes).some((node) => node.nodeType === Node.TEXT_NODE && /R\$\s?\d/.test(node.textContent ?? '')),
  )
}

/** Todo preço visível está num elemento `.price`, que o CSS deixa com números de largura fixa. */
function expectAllPricesTabular(container: HTMLElement) {
  const prices = priceElements(container)
  expect(prices.length).toBeGreaterThan(0)
  for (const el of prices) expect(el, el.textContent ?? '').toHaveClass('price')
}

describe('Preços', () => {
  it('o CSS dá números de largura fixa à classe .price', () => {
    const css = readFileSync(resolve(__dirname, '../index.css'), 'utf8')
    expect(css).toMatch(/^\.price \{[^}]*font-variant-numeric:\s*tabular-nums;/m)
  })

  it('usam números de largura fixa na vitrine', async () => {
    const { container } = renderApp('/')
    await screen.findByRole('heading', { name: sampleProducts[0].name })
    expectAllPricesTabular(container)
  })

  it('usam números de largura fixa na página do produto', async () => {
    const product = sampleProducts.find((p) => p.originalPrice) ?? sampleProducts[0]
    const { container } = renderApp(`/produtos/${product.id}`)
    await screen.findByRole('heading', { level: 1, name: product.name })
    expectAllPricesTabular(container)
  })

  it('usam números de largura fixa no carrinho', async () => {
    seedFakeCart(buyerUserId, [cartItem(sampleProducts[2], 2), cartItem(sampleProducts[1], 1)])
    const { container } = renderApp('/carrinho', { loggedIn: 'buyer' })
    await screen.findByRole('heading', { name: 'Carrinho' })
    expectAllPricesTabular(container)
  })

  it('só o componente Price formata preço para a tela (pedidos e envios incluídos)', () => {
    const root = resolve(__dirname, '..')
    const files = (readdirSync(root, { recursive: true }) as string[])
      .filter((f) => /\.tsx$/.test(f) && !/\.test\.tsx$/.test(f) && !/[\\/]test[\\/]/.test(f))
      .filter((f) => !/components[\\/]Price\.tsx$/.test(f))
    const offenders = files.filter((f) => /\bformatPrice\(/.test(readFileSync(join(root, f), 'utf8')))
    expect(offenders).toEqual([])
  })
})
