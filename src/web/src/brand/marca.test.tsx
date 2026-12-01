import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../test/render'

/** A marca que quem usa o site vê: o logo do Achado e nenhum "Marketplace" na tela. */
describe('marca Achado no site', () => {
  it('o cabeçalho mostra o logo, lido como "Achado", que leva à página inicial', async () => {
    renderApp('/')

    const logo = within(screen.getByRole('banner')).getByRole('img', { name: 'Achado' })
    expect(logo.closest('a')).toHaveAttribute('href', '/')
    // A faixa do cabeçalho é grafite nos dois temas: o logo é sempre a versão para fundo escuro.
    expect(logo).toHaveAttribute('src', expect.stringContaining('achado-escuro'))
  })

  it('o logo do rodapé acompanha o tema', async () => {
    const { user } = renderApp('/')
    const footerLogo = () => within(screen.getByRole('contentinfo')).getByRole('img', { name: 'Achado' })

    expect(footerLogo()).toHaveAttribute('src', expect.stringContaining('achado-claro'))

    await user.click(screen.getByRole('button', { name: 'Tema escuro' }))

    expect(footerLogo()).toHaveAttribute('src', expect.stringContaining('achado-escuro'))
  })

  it('a página inicial diz "Venda no Achado" e o rodapé assina Achado, sem "Marketplace"', async () => {
    renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Venda no Achado' })).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/© \d{4} Achado/)
    expect(document.body).not.toHaveTextContent(/Marketplace/i)
  })

  it('"Minha conta" chama para vender no Achado, sem "Marketplace"', async () => {
    renderApp('/minha-conta', { loggedIn: 'buyer' })

    expect(await screen.findByText('Quer vender no Achado?')).toBeInTheDocument()
    expect(document.body).not.toHaveTextContent(/Marketplace/i)
  })
})
