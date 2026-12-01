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

function px(value: string | undefined): number {
  const match = value?.match(/^(\d+(?:\.\d+)?)px$/)
  if (!match) throw new Error(`valor não está em px: ${value}`)
  return Number(match[1])
}

const cssWithoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '')

describe('cantos', () => {
  it('os tokens de canto ficam entre 6 e 8 px', () => {
    const radii = Object.entries(themes.claro).filter(([name]) => /^radius(-sm|-lg)?$/.test(name))
    expect(radii.map(([name]) => name)).toEqual(expect.arrayContaining(['radius', 'radius-sm']))
    for (const [, value] of radii) {
      expect(px(value)).toBeGreaterThanOrEqual(6)
      expect(px(value)).toBeLessThanOrEqual(8)
    }
  })

  it('todo border-radius do CSS vem de token (ou é círculo)', () => {
    const values = [...cssWithoutComments.matchAll(/border-radius:\s*([^;]+);/g)].map((m) => m[1].trim())
    const literal = values.filter((v) => !/^var\(--radius[a-z-]*\)$/.test(v) && v !== '50%')
    expect(literal).toEqual([])
  })
})

describe('sombras', () => {
  const shadows = Object.entries(themes.claro).filter(([name]) => /^shadow(-[a-z]+)?$/.test(name))

  it.each(shadows)('--%s é quase invisível no claro (opacidade ≤ 0,08, desfoque ≤ 8 px)', (_, value) => {
    const match = value.match(/^0 (\d+)px (\d+)px rgb\(0 0 0 \/ (0?\.\d+)\)$/)
    expect(match, value).not.toBeNull()
    expect(Number(match![2])).toBeLessThanOrEqual(8)
    expect(Number(match![3])).toBeLessThanOrEqual(0.08)
  })

  it('todo box-shadow do CSS vem de token', () => {
    const values = [...cssWithoutComments.matchAll(/box-shadow:\s*([^;]+);/g)].map((m) => m[1].trim())
    expect(values.filter((v) => !/^var\(--shadow[a-z-]*\)$/.test(v) && v !== 'none')).toEqual([])
  })
})

describe('escala de espaçamento', () => {
  const spaces = Object.entries(themes.claro).filter(([name]) => /^space-\d+$/.test(name))

  it('existe, de 4 px até 64 px', () => {
    const values = spaces.map(([, value]) => px(value))
    expect(values).toContain(4)
    expect(values).toContain(64)
  })

  it.each(spaces)('--%s é múltiplo de 4 px', (_, value) => {
    expect(px(value) % 4).toBe(0)
  })
})

describe('fonte Inter', () => {
  const fontFaces = [...cssWithoutComments.matchAll(/@font-face \{[^}]*\}/g)].map((m) => m[0])

  it('vem empacotada do @fontsource-variable/inter, só o subconjunto latin', () => {
    expect(fontFaces).toHaveLength(1)
    expect(fontFaces[0]).toMatch(/font-family:\s*'Inter Variable'/)
    expect(fontFaces[0]).toMatch(/url\('@fontsource-variable\/inter\/files\/inter-latin-wght-normal\.woff2'\)/)
  })

  it('é a primeira fonte do site', () => {
    const root = cssWithoutComments.match(/^:root \{[^}]*\}/m)![0]
    expect(root).toMatch(/font-family:\s*'Inter Variable',/)
  })

  it('não chama o Google Fonts', () => {
    const html = readFileSync(resolve(__dirname, '../../index.html'), 'utf8')
    expect(html + css).not.toMatch(/fonts\.(googleapis|gstatic)\.com/)
  })
})

describe('texto', () => {
  it('o texto base fica entre 15 e 16 px', () => {
    const size = px(themes.claro['font-size-base'])
    expect(size).toBeGreaterThanOrEqual(15)
    expect(size).toBeLessThanOrEqual(16)
    expect(cssWithoutComments.match(/^body \{[^}]*\}/m)?.[0]).toMatch(/font-size:\s*var\(--font-size-base\)/)
  })

  it.each(['h1', 'h2', 'h3'])('%s é firme (peso ≥ 600)', (tag) => {
    const rule = cssWithoutComments.match(new RegExp(`^(?:[a-z0-9, ]*\\b)?${tag}\\b[a-z0-9, ]* \\{[^}]*\\}`, 'm'))?.[0]
    expect(Number(rule?.match(/font-weight:\s*(\d+)/)?.[1])).toBeGreaterThanOrEqual(600)
  })
})
