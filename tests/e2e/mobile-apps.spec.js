import { test, expect } from '@playwright/test'

test('mobile work supports screen selection, keyboard navigation and every case study', async ({ page }) => {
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
  for (const [slug, count] of [['zalio-mobile', 8], ['zalio-train', 12], ['hasti-mobile', 4]]) {
    await page.goto(`/projects/${slug}`)
    await expect(page.locator('.case-study-gallery img')).toHaveCount(count)
    await expect(page.locator('.case-study-gallery figcaption')).toContainText({ 'zalio-mobile': 'store', 'zalio-train': 'test data', 'hasti-mobile': 'made-up business and leads' }[slug])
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

test('Hasti Mobile shows every screen, its status and its website', async ({ page }) => {
  await page.goto('/#app-hasti-mobile')
  const hasti = page.locator('#app-hasti-mobile')
  await expect(hasti.getByRole('heading', { level: 3 })).toContainText('Hasti Mobile')
  for (const label of ['Home', 'Pipeline', 'Leads', 'Alerts']) {
    await hasti.getByRole('button', { name: label, exact: true }).click()
    const image = hasti.getByRole('img')
    await expect(image).toHaveAttribute('alt', new RegExp(label))
    await expect.poll(() => image.evaluate(element => element.complete && element.naturalWidth > 0)).toBe(true)
  }
  await expect(hasti).toContainText(/No public store release yet/)
  await expect(hasti.getByRole('link', { name: /Open Hasti Mobile/ })).toHaveAttribute('href', 'https://hasti.com.au/')
})

test('on a phone the row of screen names follows the arrow buttons', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#app-zalio-train')
  const train = page.locator('#app-zalio-train')
  await train.getByRole('button', { name: 'Previous Zalio Train screenshot', exact: true }).click()
  await expect(train.getByRole('button', { name: 'Sign in', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(train.getByRole('button', { name: 'Sign in', exact: true })).toBeInViewport({ ratio: 0.9 })
})
