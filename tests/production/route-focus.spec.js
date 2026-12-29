import { expect, test } from '@playwright/test'

test('keyboard navigation from a case study continues in the contact section', async ({ page }) => {
  await page.goto('/projects/oneride')
  const discuss = page.getByRole('link', { name: 'Discuss a similar project', exact: true })
  await discuss.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/#contact')
  await expect(page.locator('#contact')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.locator('#contact .contact-path').first()).toBeFocused()
})

test('returning to the homepage moves focus to main without skipping the initial skip link', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()

  await page.goto('/projects')
  const back = page.getByRole('main').getByRole('link', { name: 'Back to the portfolio', exact: true })
  await back.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('main')).toBeFocused()
})

test('a fragment link to a form control keeps it in the tab order', async ({ page }) => {
  await page.goto('/')
  const email = page.locator('#contact-email')
  await email.evaluate(field => {
    const link = document.createElement('a')
    link.href = '#contact-email'
    link.textContent = 'Jump to email'
    field.closest('form').before(link)
  })
  await page.getByRole('link', { name: 'Jump to email' }).focus()
  await page.keyboard.press('Enter')
  await expect(email).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  await expect(email).toBeFocused()
})

test('a prepared enquiry keeps its focused field in view on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.install()
  await page.goto('/projects?compare=zalio-crm,oneride#project-shortlist')
  await page.getByRole('button', { name: 'Prepare an enquiry', exact: true }).click()
  const message = page.locator('#contact-message')
  await expect(message).toBeFocused()
  // Advance beyond the delayed fragment scroll used to absorb layout shifts.
  await page.clock.runFor(600)
  await expect(message).toBeFocused()
  await expect(message).toBeInViewport({ ratio: 0.5 })
})
