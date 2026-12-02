import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'

// Foto 1200×900 com câmera e GPS no EXIF ("a casa do vendedor"); gerada uma vez e versionada.
const photoPath = fileURLToPath(new URL('../fixtures/foto-com-gps.jpg', import.meta.url))
const run = `${Date.now()}${Math.floor(Math.random() * 1000)}`

/**
 * A imagem tem EXIF com o ponteiro do GPS (tag 0x8825 no IFD0)? Lê o bloco TIFF do EXIF (APP1 do JPEG ou
 * chunk EXIF do WebP/AVIF), sem biblioteca: só o suficiente para responder isso.
 */
function hasGps(image: Buffer): boolean {
  for (let start = image.indexOf('Exif\0\0'); start >= 0; start = image.indexOf('Exif\0\0', start + 1)) {
    if (tiffHasGps(image, start + 6)) return true
  }
  // WebP/AVIF guardam o TIFF direto, sem o prefixo "Exif\0\0".
  for (const marker of ['II*\0', 'MM\0*']) {
    for (let start = image.indexOf(marker); start >= 0; start = image.indexOf(marker, start + 1)) {
      if (tiffHasGps(image, start)) return true
    }
  }
  return false
}

function tiffHasGps(image: Buffer, tiff: number): boolean {
  if (tiff + 8 > image.length) return false
  const little = image.toString('latin1', tiff, tiff + 2) === 'II'
  const u16 = (at: number) => (little ? image.readUInt16LE(at) : image.readUInt16BE(at))
  const u32 = (at: number) => (little ? image.readUInt32LE(at) : image.readUInt32BE(at))
  if (u16(tiff + 2) !== 42) return false
  const ifd = tiff + u32(tiff + 4)
  if (ifd + 2 > image.length) return false
  const entries = u16(ifd)
  for (let i = 0; i < entries; i++) {
    const entry = ifd + 2 + i * 12
    if (entry + 2 > image.length) return false
    if (u16(entry) === 0x8825) return true
  }
  return false
}

test('foto enviada pela tela vira a Capa, sem GPS, e o imgproxy só aceita URL assinada', async ({ page }) => {
  const productName = `Cafeteira E2E ${run}`
  const original = readFileSync(photoPath)
  expect(hasGps(original)).toBe(true) // o leitor de EXIF do teste enxerga o GPS do original

  // Vendedora: conta nova, perfil de vendedor e um produto.
  await page.goto('/cadastro')
  await page.getByLabel('Nome').fill('Vendedora Fotos')
  await page.getByLabel('Email').fill(`fotos-${run}@e2e.test`)
  await page.getByLabel('Senha').fill('Senha-forte-123')
  await page.getByRole('button', { name: 'Criar conta' }).click()
  await page.getByRole('button', { name: 'Começar a vender' }).click()
  await page.getByRole('link', { name: 'Vender' }).click()
  await page.getByLabel('Nome do produto').fill(productName)
  await page.getByLabel('Preço (R$)').fill('349,90')
  await page.getByLabel('Estoque').fill('2')
  await page.getByRole('button', { name: 'Continuar para as fotos' }).click()

  // Rascunho: Publicar só liga com Foto. O navegador faz o PUT direto no storage e a API confirma.
  await expect(page.getByRole('heading', { level: 1, name: 'Fotos do produto' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Publicar' })).toBeDisabled()
  await page.getByLabel('Enviar foto').setInputFiles(photoPath)
  await expect(page.getByText('Foto enviada!')).toBeVisible()
  await page.getByRole('button', { name: 'Publicar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: productName })).toBeVisible()

  // A vitrine mostra a Capa no cartão (o gateway guarda a listagem alguns segundos: recarrega até aparecer).
  const card = page.getByRole('article').filter({ hasText: productName })
  await expect(async () => {
    await page.goto(`/?busca=${encodeURIComponent(productName)}`)
    await expect(card.locator('img')).toHaveAttribute('src', /^\/img\//, { timeout: 1_000 })
  }).toPass({ timeout: 20_000 })
  const cover = (await card.locator('img').getAttribute('src'))!
  await expect(card.locator('img')).toHaveJSProperty('complete', true)
  expect(await card.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(400)

  // A Variação servida pelo /img/** não leva o GPS (nem a câmera) do original.
  const variation = await page.request.get(cover)
  expect(variation.status()).toBe(200)
  const body = await variation.body()
  expect(hasGps(body)).toBe(false)
  expect(body.includes('E2E-CAMERA')).toBe(false)

  // A mesma URL sem assinatura é recusada.
  const unsigned = cover.replace(/^\/img\/[^/]+\//, '/img/insecure/')
  expect((await page.request.get(unsigned)).status()).toBe(403)
})
