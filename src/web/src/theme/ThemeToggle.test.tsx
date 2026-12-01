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

describe('light/dark theme', () => {
  it('the first visit opens light, even with the system in dark mode', async () => {
    systemPrefersDark()
    renderApp('/')

    expect(await screen.findByRole('button', { name: 'Tema escuro' })).toHaveAttribute('aria-pressed', 'false')
    expect(theme()).toBe('light')
  })

  it('the header button turns the dark theme on and says it is active', async () => {
    const { user } = renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Tema escuro' }))

    expect(theme()).toBe('dark')
    expect(themeButton()).toHaveAttribute('aria-pressed', 'true')
  })

  it('remembers the choice: the next visit starts in the chosen theme', async () => {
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
