import { describe, expect, it } from 'vitest'
import claro from './achado-claro.svg?raw'
import escuro from './achado-escuro.svg?raw'
import icone from './achado-icone.svg?raw'
import umaCor from './achado-uma-cor.svg?raw'

// Os quatro SVGs do logo (T-031e), lidos como texto. Imports explícitos (e não import.meta.glob, que ignora
// caminhos com pasta oculta, como as worktrees em .claude/): se um arquivo faltar, o teste quebra na hora.
const logos: Record<string, string> = {
  'achado-claro.svg': claro,
  'achado-escuro.svg': escuro,
  'achado-uma-cor.svg': umaCor,
  'achado-icone.svg': icone,
}

describe('logo do Achado', () => {
  it.each(Object.keys(logos))('%s só usa contornos, sem texto nem fonte', (arquivo) => {
    const svg = logos[arquivo]
    expect(svg).toMatch(/<svg[\s>]/)
    expect(svg).not.toMatch(/<text[\s>]/i)
    expect(svg).not.toMatch(/<tspan[\s>]/i)
    expect(svg).not.toMatch(/font-family|font-face|font:|@import|<font[\s>]/i)
  })
})
