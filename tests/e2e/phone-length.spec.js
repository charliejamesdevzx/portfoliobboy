import { test, expect } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 } })

test('earlier projects are folded on phones and open with one button', async ({ page }) => {
  await page.goto('/#experience')
  const experience = page.locator('#experience')
  const earlier = experience.getByRole('button', { name: /Filtra Coffee POS System/ })
  await expect(experience.getByText('Earlier project engagements')).toBeVisible()
  await expect(earlier).toBeHidden()
  const toggle = experience.getByRole('button', { name: 'Show 7 earlier projects' })
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await toggle.click()
  await expect(earlier).toBeVisible()
  await expect(experience.getByRole('button', { name: 'Hide earlier projects' })).toHaveAttribute('aria-expanded', 'true')
})

test('certificates can be swiped sideways without moving the page, and opened as a grid', async ({ page }) => {
  await page.goto('/#education')
  const gallery = page.locator('#certificate-gallery')
  await gallery.scrollIntoViewIfNeeded()
  await expect(gallery.locator('a')).toHaveCount(6)
  expect(await gallery.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true)
  await gallery.evaluate(element => { element.scrollLeft = element.scrollWidth })
  await expect(gallery.locator('a').last()).toBeInViewport({ ratio: 0.9 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.getByRole('button', { name: 'Show all 18 certificates' }).click()
  await expect(gallery.locator('a')).toHaveCount(18)
  expect(await gallery.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
})

test('desktop still shows every project without a button', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/#experience')
  await expect(page.locator('#experience').getByRole('button', { name: /Filtra Coffee POS System/ })).toBeVisible()
  await expect(page.locator('#experience').getByRole('button', { name: /earlier projects/ })).toHaveCount(0)
})
