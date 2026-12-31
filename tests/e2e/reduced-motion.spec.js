import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.scrollBehaviors = []
    const scrollIntoView = Element.prototype.scrollIntoView
    Element.prototype.scrollIntoView = function (options) {
      window.scrollBehaviors.push(options?.behavior)
      return scrollIntoView.call(this, options)
    }
  })
})

const chooseFromPalette = async page => {
  await page.getByRole('button', { name: /Open command palette/ }).click()
  await page.keyboard.type('Experience')
  await page.keyboard.press('Enter')
  await expect(page.locator('#experience')).toBeFocused()
}
const requestCall = async page => {
  await page.getByRole('button', { name: 'Request this call' }).first().click()
  await expect(page.locator('#contact-message')).toBeFocused()
}

for (const [reducedMotion, expected] of [['reduce', 'instant'], ['no-preference', 'smooth']]) {
  for (const [name, act] of [['command palette', chooseFromPalette], ['call request', requestCall]]) {
    test(`the ${name} jump is ${expected} when motion is "${reducedMotion}"`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion })
      await page.goto('/')
      await act(page)
      expect(await page.evaluate(() => window.scrollBehaviors.at(-1))).toBe(expected)
    })
  }
}
