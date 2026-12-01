import { expect, test } from '@playwright/test'

// O sistema em escuro não muda a primeira visita: o site abre claro até a pessoa escolher.
test.use({ colorScheme: 'dark' })

test('tema escuro escolhido continua escuro ao recarregar, já no primeiro carregamento', async ({ page }) => {
  await page.goto('/')
  const html = page.locator('html')
  const themeButton = page.getByRole('button', { name: 'Tema escuro' })

  await expect(html).toHaveAttribute('data-theme', 'light')
  await expect(themeButton).toHaveAttribute('aria-pressed', 'false')

  await themeButton.click()
  await expect(html).toHaveAttribute('data-theme', 'dark')

  // Tema registrado assim que o <html> existe, antes de o app (módulo JS) rodar: prova o script do <head>.
  await page.addInitScript(() => {
    document.addEventListener(
      'readystatechange',
      () => {
        if (document.readyState === 'interactive') {
          ;(window as unknown as { themeAtParse?: string }).themeAtParse = document.documentElement.dataset.theme
        }
      },
      { once: true },
    )
  })
  await page.reload()

  expect(await page.evaluate(() => (window as unknown as { themeAtParse?: string }).themeAtParse)).toBe('dark')
  await expect(html).toHaveAttribute('data-theme', 'dark')
  await expect(page.getByRole('button', { name: 'Tema escuro' })).toHaveAttribute('aria-pressed', 'true')
})

test('a aba do navegador se chama Achado', async ({ page }) => {
  await page.goto('/')

  await expect(page).toHaveTitle(/Achado/)
})
