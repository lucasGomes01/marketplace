/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Kit de ícones do Achado (aba do navegador e tela inicial do celular), conferido como arquivos: o que o
 * index.html e o manifest citam tem que existir em public/ e ter o tamanho anunciado. Os PNGs e o .ico saem de
 * scripts/gerar-icones.mjs.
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

describe('kit de ícones do Achado', () => {
  it('a aba usa o ícone reduzido do logo em SVG, com .ico de reserva', () => {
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
    expect(bytes.readUInt16LE(4)).toBeGreaterThan(0)
  })

  it('o iPhone usa um ícone de 180 px', () => {
    const href = tagAttr(/<link [^>]*rel="apple-touch-icon"[^>]*>/, 'href')
    expect(href).toBeDefined()
    expect(pngSize(publicFile(href!))).toEqual([180, 180])
  })

  it('o manifest se chama Achado, tem cor de tema e ícones de 192 e 512 px que existem', () => {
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

  it('a barra do navegador no celular usa a mesma cor de tema do manifest', () => {
    const manifest = JSON.parse(readFileSync(resolve(publicDir, 'manifest.webmanifest'), 'utf8'))
    expect(tagAttr(/<meta [^>]*name="theme-color"[^>]*>/, 'content')).toBe(manifest.theme_color)
  })
})
