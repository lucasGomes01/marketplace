/**
 * Gera o kit de ícones do Achado em public/ a partir do ícone reduzido do logo (src/brand/achado-icone.svg, T-031e):
 *
 * - favicon.svg: cópia do ícone reduzido (etiqueta âmbar, fundo transparente);
 * - favicon.ico: o mesmo ícone em 16, 32 e 48 px (PNGs dentro do .ico), para navegadores sem favicon SVG;
 * - apple-touch-icon.png (180), icon-192.png e icon-512.png: a etiqueta sobre um quadrado petróleo, porque a etiqueta
 *   âmbar sozinha some sobre fundo claro e a tela inicial do celular não tem fundo fixo. Sem cantos arredondados:
 *   o sistema recorta.
 *
 * Os arquivos gerados são versionados; rode de novo quando o logo mudar. Usa o Chromium do Playwright do projeto
 * e2e/ (nada novo no package.json do web). Rodar de src/web, com as dependências do e2e instaladas
 * (`cd ../../e2e && npm ci && npx playwright install chromium`):
 *
 *   node scripts/gerar-icones.mjs
 */
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const web = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = resolve(web, 'public')
const iconSvgPath = resolve(web, 'src/brand/achado-icone.svg')

const require = createRequire(resolve(web, '../../e2e/package.json'))
const { chromium } = require('@playwright/test')

/** Petróleo da marca (o mesmo --brand do tema claro). */
const PETROLEO = '#0B5C6B'

// Só o desenho do ícone (sem <title>, comentários nem tamanho fixo), para reusar dentro de outro SVG.
const iconSvg = readFileSync(iconSvgPath, 'utf8')
const iconShapes = iconSvg.match(/<path[\s\S]*?\/>/g).join('')

/** Ícone reduzido, sem fundo, ocupando o quadrado (favicon). */
const faviconSvg = (size) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="${size}" height="${size}">${iconShapes}</svg>`

/** Etiqueta centrada sobre um quadrado petróleo, com margem para a área segura dos ícones de app. */
const appIconSvg = (size) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 24 24" width="${size}" height="${size}">` +
  `<rect x="-4" y="-4" width="24" height="24" fill="${PETROLEO}"/>${iconShapes}</svg>`

async function renderPng(browser, svg, size) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 })
  await page.setContent(
    `<!doctype html><html><body style="margin:0;background:transparent">${svg}</body></html>`,
  )
  const png = await page.locator('svg').screenshot({ omitBackground: true, type: 'png' })
  await page.close()
  return png
}

/** Empacota PNGs num .ico (formato aceito desde o Windows Vista e por todos os navegadores atuais). */
function ico(images) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(images.length, 4)

  let offset = 6 + 16 * images.length
  const entries = images.map(({ size, png }) => {
    const entry = Buffer.alloc(16)
    entry.writeUInt8(size >= 256 ? 0 : size, 0)
    entry.writeUInt8(size >= 256 ? 0 : size, 1)
    entry.writeUInt8(0, 2) // sem paleta
    entry.writeUInt8(0, 3)
    entry.writeUInt16LE(1, 4) // planos
    entry.writeUInt16LE(32, 6) // bits por pixel
    entry.writeUInt32LE(png.length, 8)
    entry.writeUInt32LE(offset, 12)
    offset += png.length
    return entry
  })
  return Buffer.concat([header, ...entries, ...images.map(({ png }) => png)])
}

const browser = await chromium.launch()
try {
  copyFileSync(iconSvgPath, resolve(publicDir, 'favicon.svg'))

  const icoImages = []
  for (const size of [16, 32, 48]) icoImages.push({ size, png: await renderPng(browser, faviconSvg(size), size) })
  writeFileSync(resolve(publicDir, 'favicon.ico'), ico(icoImages))

  for (const [file, size] of [
    ['apple-touch-icon.png', 180],
    ['icon-192.png', 192],
    ['icon-512.png', 512],
  ]) {
    writeFileSync(resolve(publicDir, file), await renderPng(browser, appIconSvg(size), size))
  }
  console.log('Kit de ícones gerado em public/.')
} finally {
  await browser.close()
}
