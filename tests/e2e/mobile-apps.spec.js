import { test, expect } from '@playwright/test'

test('mobile work supports screen selection, keyboard navigation and both case studies', async ({ page }) => {
  await page.goto('/#mobile-apps')
  const zalio = page.locator('#app-zalio-mobile')
  await expect(zalio.getByRole('heading', { level: 3 })).toContainText('Zalio')
  await zalio.getByRole('button', { name: 'CRM inbox', exact: true }).click()
  await expect(zalio.getByRole('img')).toHaveAttribute('alt', /CRM inbox/)
  await expect(zalio.getByRole('button', { name: 'CRM inbox', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await zalio.getByRole('button', { name: 'Next Zalio screenshot', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(zalio.getByRole('img')).toHaveAttribute('alt', /Menu/)
  await expect(zalio.getByRole('link', { name: /Open Zalio on App Store/ })).toHaveAttribute('href', /id6826955941/)
  for (const [slug, count] of [['zalio-mobile', 8], ['zalio-train', 12]]) {
    await page.goto(`/projects/${slug}`)
    await expect(page.locator('.case-study-gallery img')).toHaveCount(count)
    await expect(page.locator('.case-study-gallery figcaption')).toContainText(slug === 'zalio-train' ? 'test data' : 'store')
  }
})

test('failed images leave project details and other screen controls available', async ({ page }) => {
  await page.route('**/projects/mobile/zalio-iphone-1-home.webp', route => route.abort())
  await page.goto('/#mobile-apps')
  const app = page.locator('#app-zalio-mobile')
  await expect(app.getByRole('status')).toContainText('Preview unavailable')
  await app.getByRole('button', { name: 'CRM inbox', exact: true }).click()
  await expect(app.getByRole('img')).toBeVisible()
  await expect(app.getByRole('link', { name: 'Engineering case study' })).toBeVisible()
})

for (const width of [375, 1440]) {
  test(`both themes keep mobile app screens readable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto('/#mobile-apps')
    for (const theme of ['dark', 'light']) {
      await page.evaluate(value => document.documentElement.dataset.theme = value, theme)
      await expect(page.locator('#app-zalio-mobile .mobile-app-screen img')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      await page.locator('#app-zalio-train').scrollIntoViewIfNeeded()
      await page.locator('#app-zalio-train').getByRole('button', { name: 'Workout logging', exact: true }).click()
      await expect(page.locator('#app-zalio-train img')).toHaveAttribute('alt', /Workout logging/)
    }
  })
}
