import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../test/render'

/** A marca que quem usa o site vê: o logo do Achado e nenhum "Marketplace" na tela. */
const headerLogo = () => within(screen.getByRole('banner')).getByRole('img', { name: 'Achado' })
const footerLogo = () => within(screen.getByRole('contentinfo')).getByRole('img', { name: 'Achado' })
const renderedImage = (logo: HTMLElement) => logo.getAttribute('src')

describe('Achado brand on the site', () => {
  it('the header shows the logo, read as "Achado", linking to the home page', async () => {
    renderApp('/')

    expect(headerLogo().closest('a')).toHaveAttribute('href', '/')
  })

  it('the footer logo follows the theme', async () => {
    const { user } = renderApp('/')
    const lightThemeLogo = renderedImage(footerLogo())

    await user.click(screen.getByRole('button', { name: 'Tema escuro' }))

    expect(renderedImage(footerLogo())).not.toBe(lightThemeLogo)
  })

  it('the header logo is the dark-background version in both themes (the header band is always graphite)', async () => {
    const { user } = renderApp('/')
    const headerInLight = renderedImage(headerLogo())
    expect(headerInLight).not.toBe(renderedImage(footerLogo()))

    await user.click(screen.getByRole('button', { name: 'Tema escuro' }))

    // No escuro, o rodapé passa à versão de fundo escuro: a mesma que o cabeçalho usa desde o início.
    expect(renderedImage(headerLogo())).toBe(headerInLight)
    expect(renderedImage(footerLogo())).toBe(headerInLight)
  })

  it('the home page says "Venda no Achado" and the footer signs Achado, with no "Marketplace"', async () => {
    renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Venda no Achado' })).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/© \d{4} Achado/)
    expect(document.body).not.toHaveTextContent(/Marketplace/i)
  })

  it('"Minha conta" invites the user to sell on Achado, with no "Marketplace"', async () => {
    renderApp('/minha-conta', { loggedIn: 'buyer' })

    expect(await screen.findByText('Quer vender no Achado?')).toBeInTheDocument()
    expect(document.body).not.toHaveTextContent(/Marketplace/i)
  })
})
