/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Kit de ícones do Achado (aba do navegador e tela inicial do celular), conferido como arquivos: o que o
 * index.html e o manifest citam tem que existir em public/ e ter o tamanho anunciado. Os PNGs e o .ico saem de
 * scripts/generate-icons.mjs.
 */
const web = resolve(__dirname, '../..')
const publicDir = resolve(web, 'public')
const html = readFileSync(resolve(web, 'index.html'), 'utf8')
const head = html.slice(0, html.indexOf('</head>'))

const publicFile = (href: string) => resolve(publicDir, href.replace(/^\//, ''))

function tagAttr(tag: RegExp, attr: string): string | undefined {
  const match = head.match(tag)
  return match?.[0].match(new RegExp(`${attr}="([^"]*)"`))?.[1]
}

/** Largura e altura de um PNG, lidas do cabeçalho IHDR. */
function pngSize(file: string): [number, number] {
  const bytes = readFileSync(file)
  expect(bytes.subarray(1, 4).toString('ascii')).toBe('PNG')
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)]
}

describe('Achado icon kit', () => {
  it('the tab uses the reduced logo icon as SVG, with an .ico fallback', () => {
    const svg = tagAttr(/<link [^>]*rel="icon"[^>]*type="image\/svg\+xml"[^>]*>/, 'href')
    expect(svg).toBe('/favicon.svg')
    expect(readFileSync(publicFile(svg!), 'utf8')).toBe(
      readFileSync(resolve(web, 'src/brand/achado-icone.svg'), 'utf8'),
    )

    const ico = tagAttr(/<link [^>]*rel="icon"[^>]*sizes="[^"]*"[^>]*>/, 'href')
    expect(ico).toBe('/favicon.ico')
    const bytes = readFileSync(publicFile(ico!))
    // Cabeçalho ICONDIR: reservado 0, tipo 1 (ícone), ao menos uma imagem.
    expect([bytes.readUInt16LE(0), bytes.readUInt16LE(2)]).toEqual([0, 1])
    const count = bytes.readUInt16LE(4)
    expect(count).toBeGreaterThan(0)

    // O sizes do <link> anuncia exatamente as imagens dentro do .ico (entradas de 16 bytes; 0 = 256 px).
    const contained = Array.from({ length: count }, (_, i) => {
      const [w, h] = [bytes.readUInt8(6 + 16 * i), bytes.readUInt8(7 + 16 * i)].map((v) => v || 256)
      return `${w}x${h}`
    })
    expect(tagAttr(/<link [^>]*rel="icon"[^>]*sizes="[^"]*"[^>]*>/, 'sizes')?.split(/\s+/).sort()).toEqual(contained.sort())
  })

  it('the iPhone uses a 180 px icon', () => {
    const href = tagAttr(/<link [^>]*rel="apple-touch-icon"[^>]*>/, 'href')
    expect(href).toBeDefined()
    expect(pngSize(publicFile(href!))).toEqual([180, 180])
  })

  it('the manifest is named Achado, has a theme color and existing 192 and 512 px icons', () => {
    const href = tagAttr(/<link [^>]*rel="manifest"[^>]*>/, 'href')
    expect(href).toBeDefined()
    const manifest = JSON.parse(readFileSync(publicFile(href!), 'utf8'))

    expect(manifest.name).toBe('Achado')
    expect(manifest.short_name).toBe('Achado')
    expect(manifest.start_url).toBe('/')
    expect(manifest.display).toBe('standalone')
    expect(manifest.theme_color).toMatch(/^#[0-9a-f]{6}$/i)
    expect(manifest.background_color).toMatch(/^#[0-9a-f]{6}$/i)

    const sizes = (manifest.icons as { src: string; sizes: string; type: string }[]).map((icon) => {
      expect(icon.type).toBe('image/png')
      expect(existsSync(publicFile(icon.src))).toBe(true)
      const [w, h] = pngSize(publicFile(icon.src))
      expect(icon.sizes).toBe(`${w}x${h}`)
      return icon.sizes
    })
    expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']))
  })

  it('the mobile browser bar uses the same theme color as the manifest', () => {
    const manifest = JSON.parse(readFileSync(resolve(publicDir, 'manifest.webmanifest'), 'utf8'))
    expect(tagAttr(/<meta [^>]*name="theme-color"[^>]*>/, 'content')).toBe(manifest.theme_color)
  })
})
