import { describe, expect, it } from 'vitest'
import html from '../../index.html?raw'

/**
 * O script curto do <head> do index.html põe o tema gravado na raiz antes da primeira pintura (sem piscar).
 * Aqui ele roda sozinho, como o navegador faria antes de carregar o app; o E2E confere no navegador de verdade.
 */
const head = html.slice(0, html.indexOf('</head>'))

function runHeadScript() {
  const inline = [...head.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1])
  expect(inline).toHaveLength(1)
  new Function(inline[0])()
}

describe('theme script in the <head>', () => {
  it('opens in the dark theme when it was chosen before', () => {
    localStorage.setItem('theme', 'dark')

    runHeadScript()

    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('opens light when no choice was saved', () => {
    runHeadScript()

    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('comes before the app in the document', () => {
    expect(html.indexOf('<script>')).toBeLessThan(html.indexOf('src="/src/main.tsx"'))
  })
})
