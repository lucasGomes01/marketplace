/// <reference types="node" />
// O CSS é lido do disco: o Vitest esvazia imports de .css (até com ?raw).
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(resolve(__dirname, '../index.css'), 'utf8')
const cssWithoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '')

/**
 * Tokens de cor como dados: o jsdom não calcula CSS, então o contraste é conferido lendo o index.css.
 * Claro = bloco `:root { ... }`; escuro = bloco `:root[data-theme='dark'] { ... }`.
 */
const LIGHT_BLOCK = /^:root \{[^}]*\}/m
const DARK_BLOCK = /^:root\[data-theme='dark'\] \{[^}]*\}/m

function tokensOf(block: RegExp): Record<string, string> {
  const match = css.match(block)
  if (!match) throw new Error(`token block not found: ${block}`)
  return Object.fromEntries([...match[0].matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]))
}

const themes = {
  light: tokensOf(LIGHT_BLOCK),
  // O escuro herda do claro o que não redefine.
  dark: { ...tokensOf(LIGHT_BLOCK), ...tokensOf(DARK_BLOCK) },
}

/** Canais sRGB (0–1) de uma cor #rrggbb. */
function channels(hex: string): number[] {
  const match = hex.match(/^#([0-9a-f]{6})$/i)
  if (!match) throw new Error(`color is not #rrggbb: ${hex}`)
  return [0, 2, 4].map((i) => parseInt(match[1].slice(i, i + 2), 16) / 255)
}

function luminanceOf([r, g, b]: number[]): number {
  const [lr, lg, lb] = [r, g, b].map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb
}

const luminance = (hex: string) => luminanceOf(channels(hex))

function contrastOfLuminances(a: number, b: number): number {
  const [hi, lo] = [a, b].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const contrast = (a: string, b: string) => contrastOfLuminances(luminance(a), luminance(b))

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

describe.each(Object.entries(themes))('%s theme color tokens', (_, tokens) => {
  it.each(TEXT_PAIRS)('text --%s on --%s meets 4.5:1 (WCAG AA)', (fg, bg) => {
    expect(contrast(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(4.5)
  })

  it.each(UI_PAIRS)('--%s on --%s meets 3:1 (WCAG AA, non-text)', (fg, bg) => {
    expect(contrast(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(3)
  })
})

describe('color usage in the CSS', () => {
  const outsideTokens = css.replace(LIGHT_BLOCK, '').replace(DARK_BLOCK, '').replace(/\/\*[\s\S]*?\*\//g, '')

  it('has no literal color outside the token definitions', () => {
    const literals = outsideTokens.match(/#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch|lab|lch)\(|(?<![\w-])(white|black)(?![\w-])/gi)
    expect(literals).toBeNull()
  })

  it('never uses amber as a text color', () => {
    expect(outsideTokens).not.toMatch(/(^|[\s;{])color:\s*var\(--offer\)/)
  })

  it('no longer depends on the system theme (prefers-color-scheme)', () => {
    expect(css).not.toMatch(/prefers-color-scheme/)
  })
})

describe('transitions', () => {
  it('the theme transition lasts 150 to 200 ms', () => {
    const duration = Number(themes.light['theme-transition']?.replace('ms', ''))
    expect(duration).toBeGreaterThanOrEqual(150)
    expect(duration).toBeLessThanOrEqual(200)
    expect(css).toMatch(/transition-duration:\s*var\(--theme-transition\)/)
  })

  it('are turned off by prefers-reduced-motion', () => {
    const reduced = css.match(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\n\}/)
    expect(reduced?.[0]).toMatch(/--theme-transition:\s*0ms/)
  })

  it('every transition in the CSS uses the token, so reduced motion turns all of them off', () => {
    const declarations = [...cssWithoutComments.matchAll(/(?:^|[\s;{])(transition(?:-duration)?):\s*([^;]+);/g)]
    expect(declarations.length).toBeGreaterThan(0)
    // Um tempo literal (0.1s, 120ms) escapa do --theme-transition e continua animando com movimento reduzido.
    const literal = declarations.filter(([, , value]) => /(?<![\w-])\d*\.?\d+m?s\b/.test(value))
    expect(literal.map(([declaration]) => declaration.trim())).toEqual([])
  })
})

describe('Achado palette', () => {
  it('starts from petrol, amber, light background, white card and graphite', () => {
    const light = themes.light
    expect(light.brand.toLowerCase()).toBe('#0b5c6b')
    expect(light.offer.toLowerCase()).toBe('#f5a524')
    expect(light.bg.toLowerCase()).toBe('#f6f7f8')
    expect(light.surface.toLowerCase()).toBe('#ffffff')
    expect(light.text.toLowerCase()).toBe('#1b1f24')
  })

  it('lightens the petrol in the dark theme', () => {
    expect(luminance(themes.dark.brand)).toBeGreaterThan(luminance(themes.light.brand))
  })
})

function px(value: string | undefined): number {
  const match = value?.match(/^(\d+(?:\.\d+)?)px$/)
  if (!match) throw new Error(`value is not in px: ${value}`)
  return Number(match[1])
}

describe('corners', () => {
  it('corner tokens are 6 to 8 px', () => {
    const radii = Object.entries(themes.light).filter(([name]) => /^radius(-sm|-lg)?$/.test(name))
    expect(radii.map(([name]) => name)).toEqual(expect.arrayContaining(['radius', 'radius-sm']))
    for (const [, value] of radii) {
      expect(px(value)).toBeGreaterThanOrEqual(6)
      expect(px(value)).toBeLessThanOrEqual(8)
    }
  })

  it('every border-radius in the CSS comes from a token (or is a circle)', () => {
    const values = [...cssWithoutComments.matchAll(/border-radius:\s*([^;]+);/g)].map((m) => m[1].trim())
    const literal = values.filter((v) => !/^var\(--radius[a-z-]*\)$/.test(v) && v !== '50%')
    expect(literal).toEqual([])
  })
})

/** `0 1px 2px rgb(0 0 0 / 0.06)` → desfoque e opacidade da sombra preta. */
function parseShadow(value: string): { blur: number; alpha: number } {
  const match = value.match(/^0 (\d+)px (\d+)px rgb\(0 0 0 \/ (0?\.\d+)\)$/)
  if (!match) throw new Error(`shadow is not "0 Ypx Bpx rgb(0 0 0 / a)": ${value}`)
  return { blur: Number(match[2]), alpha: Number(match[3]) }
}

/** Contraste entre o fundo e o mesmo fundo coberto pela sombra preta (mistura em sRGB, como o navegador pinta). */
function shadowContrast(background: string, alpha: number): number {
  const rgb = channels(background)
  return contrastOfLuminances(luminanceOf(rgb), luminanceOf(rgb.map((v) => v * (1 - alpha))))
}

/*
 * "Sombras quase invisíveis" nos dois temas. Limites:
 * - Claro: opacidade ≤ 0,08 e desfoque ≤ 8 px (o valor da spec). Sobre o --bg claro, 0,08 dá contraste ≈ 1,20 —
 *   esse é o teto de "quase invisível" usado também no escuro.
 * - Escuro: uma sombra preta quase não aparece sobre fundo quase preto (0,08 sobre o --bg escuro dá ≈ 1,01, ou seja,
 *   nada), então a opacidade sobe, mas com teto de 0,24: ≈ 1,04 sobre o --bg e ≈ 1,09 sobre o --surface escuros,
 *   ainda abaixo do teto do claro. Acima disso a sombra vira mancha em volta do cartão; abaixo de ~0,16 ela some.
 */
const SHADOW_LIMITS = {
  light: { maxAlpha: 0.08, maxBlur: 8 },
  dark: { maxAlpha: 0.24, maxBlur: 8 },
}
const SHADOW_CONTRAST_CEILING = shadowContrast(themes.light.bg, SHADOW_LIMITS.light.maxAlpha)

describe.each(Object.entries(themes))('shadows in the %s theme', (theme, tokens) => {
  const limits = SHADOW_LIMITS[theme as keyof typeof SHADOW_LIMITS]
  const shadows = Object.entries(tokens).filter(([name]) => /^shadow(-[a-z]+)?$/.test(name))

  it('defines the three shadow tokens', () => {
    expect(shadows.map(([name]) => name).sort()).toEqual(['shadow', 'shadow-lg', 'shadow-sm'])
  })

  it.each(shadows)(`--%s is nearly invisible (opacity ≤ ${limits.maxAlpha}, blur ≤ ${limits.maxBlur} px)`, (_, value) => {
    const { blur, alpha } = parseShadow(value)
    expect(blur).toBeLessThanOrEqual(limits.maxBlur)
    expect(alpha).toBeLessThanOrEqual(limits.maxAlpha)
  })

  it.each(shadows)('--%s is no heavier on the page background than the light ceiling', (_, value) => {
    expect(shadowContrast(tokens.bg, parseShadow(value).alpha)).toBeLessThanOrEqual(SHADOW_CONTRAST_CEILING + 1e-9)
  })
})

describe('box-shadow usage', () => {
  it('every box-shadow in the CSS comes from a token', () => {
    const values = [...cssWithoutComments.matchAll(/box-shadow:\s*([^;]+);/g)].map((m) => m[1].trim())
    expect(values.filter((v) => !/^var\(--shadow[a-z-]*\)$/.test(v) && v !== 'none')).toEqual([])
  })
})

describe('spacing scale', () => {
  const spaces = Object.entries(themes.light).filter(([name]) => /^space-\d+$/.test(name))

  it('exists, from 4 px to 64 px', () => {
    const values = spaces.map(([, value]) => px(value))
    expect(values).toContain(4)
    expect(values).toContain(64)
  })

  it.each(spaces)('--%s is a multiple of 4 px', (_, value) => {
    expect(px(value) % 4).toBe(0)
  })
})

describe('Inter font', () => {
  const fontFaces = [...cssWithoutComments.matchAll(/@font-face \{[^}]*\}/g)].map((m) => m[0])

  it('is bundled from @fontsource-variable/inter, latin subset only', () => {
    expect(fontFaces).toHaveLength(1)
    expect(fontFaces[0]).toMatch(/font-family:\s*'Inter Variable'/)
    expect(fontFaces[0]).toMatch(/url\('@fontsource-variable\/inter\/files\/inter-latin-wght-normal\.woff2'\)/)
  })

  it('is the first font of the site', () => {
    const root = cssWithoutComments.match(/^:root \{[^}]*\}/m)![0]
    expect(root).toMatch(/font-family:\s*'Inter Variable',/)
  })

  it('does not call Google Fonts', () => {
    const html = readFileSync(resolve(__dirname, '../../index.html'), 'utf8')
    expect(html + css).not.toMatch(/fonts\.(googleapis|gstatic)\.com/)
  })
})

describe('text', () => {
  it('base text is 15 to 16 px', () => {
    const size = px(themes.light['font-size-base'])
    expect(size).toBeGreaterThanOrEqual(15)
    expect(size).toBeLessThanOrEqual(16)
    expect(cssWithoutComments.match(/^body \{[^}]*\}/m)?.[0]).toMatch(/font-size:\s*var\(--font-size-base\)/)
  })

  it.each(['h1', 'h2', 'h3'])('%s is firm (weight ≥ 600)', (tag) => {
    const body = cssWithoutComments.match(new RegExp(`^(?:[a-z0-9, ]*\\b)?${tag}\\b[a-z0-9, ]* \\{[^}]*\\}`, 'm'))?.[0]
    expect(Number(body?.match(/font-weight:\s*(\d+)/)?.[1])).toBeGreaterThanOrEqual(600)
  })
})

describe('prices', () => {
  it('the .price class uses tabular numbers, so values line up from one card to the next', () => {
    expect(rule('.price')).toMatch(/font-variant-numeric:\s*tabular-nums/)
  })
})

/** Corpo da regra cujo seletor é exatamente `selector`. */
function rule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = cssWithoutComments.match(new RegExp(`^${escaped} \\{([^}]*)\\}`, 'm'))
  if (!match) throw new Error(`rule not found: ${selector}`)
  return match[1]
}

/** Token usado numa propriedade da regra: `color: var(--on-brand)` → `on-brand`. */
function tokenOf(body: string, property: string): string {
  const match = body.match(new RegExp(`(?:^|[\\s;])${property}:\\s*var\\(--([a-z0-9-]+)\\)`))
  if (!match) throw new Error(`${property} without a token in: ${body}`)
  return match[1]
}

describe('buttons: primary and secondary only', () => {
  const VARIANTS = ['primary', 'secondary']
  const SIZES = ['small', 'large', 'block']

  it('the CSS only defines the primary and secondary variants (plus sizes)', () => {
    const modifiers = new Set([...cssWithoutComments.matchAll(/\.button--([a-z-]+)/g)].map((m) => m[1]))
    expect([...modifiers].sort()).toEqual([...VARIANTS, ...SIZES].sort())
  })

  describe.each(Object.entries(themes))('in the %s theme', (_, tokens) => {
    it.each(VARIANTS)('the %s button text meets 4.5:1 on its background', (variant) => {
      const body = rule(`.button--${variant}`)
      expect(contrast(tokens[tokenOf(body, 'color')], tokens[tokenOf(body, 'background')])).toBeGreaterThanOrEqual(4.5)
    })

    it('the secondary button border meets 3:1 on its background', () => {
      const body = rule('.button--secondary')
      expect(contrast(tokens[tokenOf(body, 'border-color')], tokens[tokenOf(body, 'background')])).toBeGreaterThanOrEqual(3)
    })

    it('the disabled button stays readable (4.5:1)', () => {
      const body = rule('.button:disabled')
      expect(contrast(tokens[tokenOf(body, 'color')], tokens[tokenOf(body, 'background')])).toBeGreaterThanOrEqual(4.5)
    })
  })

  it('the disabled button has its own colors instead of fading the text with opacity', () => {
    const disabled = rule('.button:disabled')
    expect(disabled).not.toMatch(/opacity/)
    expect(disabled).toMatch(/cursor:\s*not-allowed/)
    for (const variant of VARIANTS) {
      const body = rule(`.button--${variant}`)
      expect(tokenOf(disabled, 'background')).not.toBe(tokenOf(body, 'background'))
      expect(tokenOf(disabled, 'color')).not.toBe(tokenOf(body, 'color'))
    }
  })
})

/** Código das telas e componentes (sem os testes). */
const screens = (readdirSync(resolve(__dirname, '..'), { recursive: true }) as string[])
  .filter((file) => file.endsWith('.tsx') && !file.endsWith('.test.tsx'))
  .map((file) => [file, readFileSync(resolve(__dirname, '..', file), 'utf8')] as const)

describe('form field', () => {
  it('text, number, select and textarea share the same field style', () => {
    const fields = screens.flatMap(([, source]) =>
      [...source.matchAll(/<(?:input|select|textarea)\b(?:=>|[^>])*>/g)]
        .map((m) => m[0])
        // O de arquivo fica escondido dentro de um rótulo com cara de botão ("Enviar foto").
        .filter((tag) => !/type="(checkbox|radio|file)"/.test(tag)),
    )
    expect(fields.length).toBeGreaterThan(5)
    // A busca do cabeçalho é a exceção: o campo fica dentro da caixa de busca, que mostra o foco por fora.
    expect(fields.filter((tag) => !/field__input|search__input/.test(tag))).toEqual([])
  })

  it('the error state uses the danger token', () => {
    expect(tokenOf(rule(".field__input[aria-invalid='true']"), 'border-color')).toBe('danger')
  })

  it('field focus uses :focus-visible with the solid focus token', () => {
    expect(rule('.field__input:focus-visible')).toMatch(/outline:\s*2px solid var\(--focus\)/)
  })
})

describe('visible focus', () => {
  it('every interactive element shows focus with :focus-visible and the focus token', () => {
    expect(rule(':focus-visible')).toMatch(/outline:\s*2px solid var\(--focus\)/)
  })

  it('no rule uses :focus instead of :focus-visible (except the skip link and the search)', () => {
    const selectors = [...cssWithoutComments.matchAll(/^([^{}\n]*:focus(?![-\w])[^{}\n]*) \{/gm)].map((m) => m[1])
    expect(selectors.sort()).toEqual(['.search__input:focus', '.skip-link:focus'])
  })

  it('every outline is solid and comes from a focus token (no transparency)', () => {
    const outlines = [...cssWithoutComments.matchAll(/(?:^|[\s;])outline(?:-color)?:\s*([^;]+);/g)].map((m) => m[1].trim())
    const allowed = /^(?:2px solid )?var\(--(focus|brand-on-ink)\)$/
    expect(outlines.filter((v) => !allowed.test(v) && v !== 'none')).toEqual([])
  })

  it('only the search input drops the outline, because the search box shows focus instead', () => {
    expect(rule('.search:focus-within')).toMatch(/outline:\s*2px solid var\(--brand-on-ink\)/)
    const none = [...cssWithoutComments.matchAll(/^([^{}\n]+) \{[^}]*outline:\s*none/gm)].map((m) => m[1])
    expect(none).toEqual(['.search__input:focus'])
  })

  it.each(Object.entries(themes))('focus meets 3:1 on the grey surface in the %s theme', (_, tokens) => {
    expect(contrast(tokens.focus, tokens['surface-muted'])).toBeGreaterThanOrEqual(3)
  })
})
