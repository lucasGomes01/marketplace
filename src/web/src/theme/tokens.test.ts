/// <reference types="node" />
// O CSS é lido do disco: o Vitest esvazia imports de .css (até com ?raw).
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(resolve(__dirname, '../index.css'), 'utf8')

/**
 * Tokens de cor como dados: o jsdom não calcula CSS, então o contraste é conferido lendo o index.css.
 * Claro = bloco `:root { ... }`; escuro = bloco `:root[data-theme='dark'] { ... }`.
 */
const LIGHT_BLOCK = /^:root \{[^}]*\}/m
const DARK_BLOCK = /^:root\[data-theme='dark'\] \{[^}]*\}/m

function tokensOf(block: RegExp): Record<string, string> {
  const match = css.match(block)
  if (!match) throw new Error(`bloco de tokens não encontrado: ${block}`)
  return Object.fromEntries([...match[0].matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]))
}

const themes = {
  claro: tokensOf(LIGHT_BLOCK),
  // O escuro herda do claro o que não redefine.
  escuro: { ...tokensOf(LIGHT_BLOCK), ...tokensOf(DARK_BLOCK) },
}

function luminance(hex: string): number {
  const match = hex.match(/^#([0-9a-f]{6})$/i)
  if (!match) throw new Error(`cor não é #rrggbb: ${hex}`)
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(match[1].slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** [primeiro plano, fundo] — texto precisa de 4,5:1. */
const TEXT_PAIRS: [string, string][] = [
  ['text', 'bg'],
  ['text', 'surface'],
  ['text', 'surface-muted'],
  ['text-muted', 'bg'],
  ['text-muted', 'surface'],
  ['text-muted', 'surface-muted'],
  ['brand', 'bg'],
  ['brand', 'surface'],
  ['brand', 'brand-soft'],
  ['on-brand', 'brand'],
  ['on-brand', 'brand-hover'],
  ['on-offer', 'offer'],
  ['success', 'surface'],
  ['success', 'success-soft'],
  ['danger', 'surface'],
  ['danger', 'danger-soft'],
  ['warning', 'surface'],
  ['warning', 'warning-soft'],
  ['on-ink', 'ink'],
  ['on-ink-muted', 'ink'],
  // Botão claro dentro da faixa escura (normal e ao passar o mouse).
  ['ink', 'on-ink'],
  ['ink', 'on-ink-muted'],
]

/** Borda forte, ícone e foco precisam de 3:1. */
const UI_PAIRS: [string, string][] = [
  ['border-strong', 'surface'],
  ['border-strong', 'bg'],
  ['focus', 'surface'],
  ['focus', 'bg'],
  ['brand-on-ink', 'ink'],
  ['offer', 'ink'],
]

describe.each(Object.entries(themes))('tokens de cor do tema %s', (_, tokens) => {
  it.each(TEXT_PAIRS)('texto --%s sobre --%s passa 4,5:1 (WCAG AA)', (fg, bg) => {
    expect(contrast(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(4.5)
  })

  it.each(UI_PAIRS)('--%s sobre --%s passa 3:1 (WCAG AA, não texto)', (fg, bg) => {
    expect(contrast(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(3)
  })
})

describe('uso das cores no CSS', () => {
  const outsideTokens = css.replace(LIGHT_BLOCK, '').replace(DARK_BLOCK, '').replace(/\/\*[\s\S]*?\*\//g, '')

  it('não tem cor literal fora da definição dos tokens', () => {
    const literals = outsideTokens.match(/#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch|lab|lch)\(|(?<![\w-])(white|black)(?![\w-])/gi)
    expect(literals).toBeNull()
  })

  it('não usa o âmbar como cor de texto', () => {
    expect(outsideTokens).not.toMatch(/(^|[\s;{])color:\s*var\(--offer\)/)
  })

  it('não depende mais do tema do sistema (prefers-color-scheme)', () => {
    expect(css).not.toMatch(/prefers-color-scheme/)
  })
})

describe('transição de tema', () => {
  it('dura de 150 a 200 ms', () => {
    const duration = Number(themes.claro['theme-transition']?.replace('ms', ''))
    expect(duration).toBeGreaterThanOrEqual(150)
    expect(duration).toBeLessThanOrEqual(200)
    expect(css).toMatch(/transition-duration:\s*var\(--theme-transition\)/)
  })

  it('é desligada com prefers-reduced-motion', () => {
    const reduced = css.match(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\n\}/)
    expect(reduced?.[0]).toMatch(/--theme-transition:\s*0ms/)
  })
})

describe('paleta do Achado', () => {
  it('parte do petróleo, âmbar, fundo claro, cartão branco e grafite', () => {
    const light = themes.claro
    expect(light.brand.toLowerCase()).toBe('#0b5c6b')
    expect(light.offer.toLowerCase()).toBe('#f5a524')
    expect(light.bg.toLowerCase()).toBe('#f6f7f8')
    expect(light.surface.toLowerCase()).toBe('#ffffff')
    expect(light.text.toLowerCase()).toBe('#1b1f24')
  })

  it('clareia o petróleo no escuro', () => {
    expect(luminance(themes.escuro.brand)).toBeGreaterThan(luminance(themes.claro.brand))
  })
})
