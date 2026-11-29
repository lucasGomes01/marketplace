// T-030d: integridade fotos × catalogo.json × creditos.json, sobre os arquivos reais (sem rede).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir, stat } from 'node:fs/promises'

const demoDir = new URL('../../', import.meta.url)
const photosDir = new URL('../src/web/public/demo/fotos/', demoDir)
const catalog = JSON.parse(await readFile(new URL('catalogo.json', demoDir), 'utf8'))
const credits = JSON.parse(await readFile(new URL('creditos.json', demoDir), 'utf8'))
const files = (await readdir(photosDir)).filter((name) => !name.startsWith('.'))
const cited = catalog.products.flatMap((product) => product.photos ?? [])

const MB = 1024 * 1024

/** Largura e altura de um WebP (cabeçalhos VP8, VP8L e VP8X). */
function webpSize(buffer) {
  assert.equal(buffer.toString('ascii', 0, 4), 'RIFF')
  assert.equal(buffer.toString('ascii', 8, 12), 'WEBP')
  const chunk = buffer.toString('ascii', 12, 16)
  if (chunk === 'VP8X') {
    return { width: buffer.readUIntLE(24, 3) + 1, height: buffer.readUIntLE(27, 3) + 1 }
  }
  if (chunk === 'VP8 ') {
    return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff }
  }
  if (chunk === 'VP8L') {
    const bits = buffer.readUInt32LE(21)
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
  }
  throw new Error(`chunk WebP desconhecido: ${chunk}`)
}

/**
 * Pendência conhecida (T-030d): o link de download aprovado destas fotos do Pexels respondeu 404, e trocar por outra
 * foto ou outro link pede aprovação do dono. Quando a foto chegar, tire o sku daqui: o teste abaixo cobra isso.
 */
const AWAITING_PHOTO = new Set(['CBU-AF-MONDIAL4L', 'CBU-AF-WALITA3000', 'CBU-LQ-OSTERIZER', 'CBU-LQ-POWERMAX'])

test('todo produto tem 1–3 fotos, sem repetir foto entre produtos', () => {
  for (const product of catalog.products) {
    const count = product.photos?.length ?? 0
    if (AWAITING_PHOTO.has(product.sku)) {
      assert.equal(count, 0, `${product.sku} já tem foto: tire-o de AWAITING_PHOTO`)
      continue
    }
    assert.ok(count >= 1 && count <= 3, `${product.sku}: ${count} fotos`)
  }
  assert.equal(new Set(cited).size, cited.length, 'foto citada por mais de um produto')
})

test('toda foto citada existe na pasta pública do web, e nenhuma foto da pasta fica sem uso', () => {
  assert.deepEqual([...files].sort(), [...cited].sort())
})

test('toda foto tem crédito com autor, fonte, link e licença Unsplash/Pexels, e nenhum crédito sobra', () => {
  assert.deepEqual(Object.keys(credits).sort(), [...files].sort())
  for (const [file, credit] of Object.entries(credits)) {
    assert.ok(credit.author, `${file}: sem autor`)
    assert.ok(['Unsplash', 'Pexels'].includes(credit.source), `${file}: fonte ${credit.source}`)
    const host = { Unsplash: 'unsplash.com', Pexels: 'www.pexels.com' }[credit.source]
    assert.equal(new URL(credit.link).host, host, `${file}: link fora de ${host}`)
    assert.equal(credit.license, `${credit.source} License`, `${file}: licença`)
  }
})

test('as fotos são WebP de até 1200 px e o total fica em ~10–15 MB', async () => {
  let total = 0
  for (const file of files) {
    assert.match(file, /\.webp$/)
    const buffer = await readFile(new URL(file, photosDir))
    const { width, height } = webpSize(buffer)
    assert.ok(Math.max(width, height) <= 1200, `${file}: ${width}x${height}`)
    assert.ok(Math.max(width, height) >= 600, `${file}: pequena demais (${width}x${height})`)
    total += (await stat(new URL(file, photosDir))).size
  }
  assert.ok(total >= 10 * MB && total <= 15 * MB, `total de ${(total / MB).toFixed(1)} MB`)
})
