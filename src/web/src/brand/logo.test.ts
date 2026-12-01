import { describe, expect, it } from 'vitest'
import lightBackground from './achado-claro.svg?raw'
import darkBackground from './achado-escuro.svg?raw'
import icon from './achado-icone.svg?raw'
import singleColor from './achado-uma-cor.svg?raw'
import { LOGO_HEIGHT, LOGO_WIDTH } from './logoSize'

// Os quatro SVGs do logo (T-031e), lidos como texto. Imports explícitos (e não import.meta.glob, que ignora
// caminhos com pasta oculta, como as worktrees em .claude/): se um arquivo faltar, o teste quebra na hora.
const logos: Record<string, string> = {
  'achado-claro.svg': lightBackground,
  'achado-escuro.svg': darkBackground,
  'achado-uma-cor.svg': singleColor,
  'achado-icone.svg': icon,
}

const wordmarks = ['achado-claro.svg', 'achado-escuro.svg', 'achado-uma-cor.svg']

describe('Achado logo', () => {
  it.each(Object.keys(logos))('%s only uses outlines, no text or font', (file) => {
    const svg = logos[file]
    expect(svg).toMatch(/<svg[\s>]/)
    expect(svg).not.toMatch(/<text[\s>]/i)
    expect(svg).not.toMatch(/<tspan[\s>]/i)
    expect(svg).not.toMatch(/font-family|font-face|font:|@import|<font[\s>]/i)
  })

  // O <img> do Logo reserva o espaço com LOGO_WIDTH × LOGO_HEIGHT (gerados junto com os SVGs por
  // scripts/generate-logo.mjs); se um SVG mudar de tamanho sem o logoSize.ts, o logo sairia distorcido.
  it.each(wordmarks)('%s has the size the Logo component reserves for it', (file) => {
    expect(logos[file]).toMatch(new RegExp(`<svg [^>]*viewBox="0 0 ${LOGO_WIDTH} ${LOGO_HEIGHT}"`))
  })
})
