import { cleanup, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '../test/render'

const theme = () => document.documentElement.dataset.theme
const themeButton = () => screen.getByRole('button', { name: 'Tema escuro' })

/** Uma nova visita: a página recarrega do zero (a raiz perde o atributo), só o que foi gravado fica. */
function reload() {
  cleanup()
  delete document.documentElement.dataset.theme
}

/** O sistema operacional está no modo escuro. */
function systemPrefersDark() {
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({
        matches: query.includes('dark'),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  )
}

afterEach(() => vi.unstubAllGlobals())

describe('tema claro/escuro', () => {
  it('a primeira visita abre clara, mesmo com o sistema no escuro', async () => {
    systemPrefersDark()
    renderApp('/')

    expect(await screen.findByRole('button', { name: 'Tema escuro' })).toHaveAttribute('aria-pressed', 'false')
    expect(theme()).toBe('light')
  })

  it('o botão do cabeçalho liga o tema escuro e diz que está ativo', async () => {
    const { user } = renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Tema escuro' }))

    expect(theme()).toBe('dark')
    expect(themeButton()).toHaveAttribute('aria-pressed', 'true')
  })

  it('lembra a escolha: a próxima visita já começa no tema escolhido', async () => {
    const first = renderApp('/')
    await first.user.click(await screen.findByRole('button', { name: 'Tema escuro' }))

    reload()
    const second = renderApp('/')

    expect(await screen.findByRole('button', { name: 'Tema escuro' })).toHaveAttribute('aria-pressed', 'true')
    expect(theme()).toBe('dark')

    // Voltar para o claro também fica gravado.
    await second.user.click(themeButton())
    reload()
    renderApp('/')

    expect(await screen.findByRole('button', { name: 'Tema escuro' })).toHaveAttribute('aria-pressed', 'false')
    expect(theme()).toBe('light')
  })
})
