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

describe('script de tema no <head>', () => {
  it('abre no tema escuro quando ele foi escolhido antes', () => {
    localStorage.setItem('theme', 'dark')

    runHeadScript()

    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('abre claro quando não há escolha gravada', () => {
    runHeadScript()

    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('vem antes do app no documento', () => {
    expect(html.indexOf('<script>')).toBeLessThan(html.indexOf('src="/src/main.tsx"'))
  })
})
