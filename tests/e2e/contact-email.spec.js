import { expect, test } from '@playwright/test'

test('an email address the server would refuse is flagged on its field before sending', async ({ page }) => {
  let submissions = 0
  await page.route('**/api/contact', route => {
    submissions++
    return route.fulfill({ status: 400, json: { error: 'A valid email address is required' } })
  })
  await page.goto('/#contact')
  await page.locator('#contact-name').fill('Portfolio QA')
  await page.locator('#contact-email').fill('qa@example.c')
  await page.locator('#contact-subject').fill('Delivery check')
  await page.locator('#contact-message').fill('A local test enquiry that is never delivered.')
  await page.getByRole('button', { name: 'Send message', exact: true }).click()
  await expect(page.locator('#contact-email-error')).toHaveText('Enter a valid email address.')
  await expect(page.locator('#contact-email')).toBeFocused()
  expect(submissions).toBe(0)
})
