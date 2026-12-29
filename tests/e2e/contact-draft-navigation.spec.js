import { test, expect } from '@playwright/test'

async function returnFromProjects(page) {
  const nav = page.getByRole('navigation', { name: 'Primary navigation', exact: true })
  await nav.getByRole('link', { name: 'Projects', exact: true }).click()
  await expect(page).toHaveURL('/projects')
  await expect(page.getByRole('heading', { name: 'Your project shortlist', exact: true })).toBeVisible()
  await nav.getByRole('link', { name: 'Contact', exact: true }).click()
}

for (const succeeds of [true, false]) {
  test(`an old ${succeeds ? 'successful' : 'failed'} send cannot erase a newer draft after navigation`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    let release
    const ready = new Promise(resolve => { release = resolve })
    let submissions = 0
    await page.route('**/api/contact', async route => {
      submissions++
      await ready
      await route.fulfill({ status: succeeds ? 200 : 500, json: succeeds ? { success: true } : {} })
    })
    await page.goto('/#contact')
    await page.getByLabel('Name', { exact: true }).fill('Portfolio QA')
    await page.getByLabel('Email', { exact: true }).fill('qa@example.test')
    await page.locator('#contact-subject').fill('First enquiry')
    await page.locator('#contact-message').fill('First local test enquiry.')
    await page.getByRole('button', { name: 'Send message', exact: true }).click()
    await expect.poll(() => submissions).toBe(1)
    await returnFromProjects(page)
    await expect(page.locator('#contact-message')).toHaveValue('')
    await page.locator('#contact-subject').fill('Newer enquiry')
    await page.locator('#contact-message').fill('Newer local private draft retained.')
    const response = page.waitForResponse(response => new URL(response.url()).pathname === '/api/contact')
    release()
    await (await response).finished()
    await returnFromProjects(page)
    await expect(page.locator('#contact-subject')).toHaveValue('Newer enquiry')
    await expect(page.locator('#contact-message')).toHaveValue('Newer local private draft retained.')
    expect(submissions).toBe(1)
  })
}

for (const timing of ['before leaving', 'after returning']) {
  test(`a send failing ${timing} keeps the draft, fallback and retry identity across navigation`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const submissions = []
    let release
    const pending = new Promise(resolve => { release = resolve })
    await page.route('**/api/contact', async route => {
      submissions.push(route.request().postDataJSON())
      await pending
      await route.fulfill({ status: 500, json: {} })
    })
    await page.goto('/#contact')
    const message = page.locator('#contact-message')
    const send = page.getByRole('button', { name: 'Send message', exact: true })
    const fallback = page.getByRole('link', { name: 'Open in your email app' })
    await page.locator('#contact-name').fill('Portfolio QA')
    await page.locator('#contact-email').fill('qa@example.test')
    await page.locator('#contact-subject').fill('Delivery check')
    await message.fill('Please keep this local test draft.')
    await send.click()
    await expect.poll(() => submissions.length).toBe(1)
    if (timing === 'before leaving') {
      release()
      await expect(fallback).toBeVisible()
    }
    await returnFromProjects(page)
    if (timing === 'after returning') {
      await expect(message).toHaveValue('')
      release()
    }
    await expect(message).toHaveValue('Please keep this local test draft.')
    await expect(fallback).toHaveAttribute('href', /subject=Delivery%20check/)
    await expect(page.locator('.form-status')).toContainText('could not confirm delivery')
    expect(submissions).toHaveLength(1)
    await send.click()
    await expect.poll(() => submissions.length).toBe(2)
    expect(submissions[0].submissionId).toBeTruthy()
    expect(submissions[1]).toEqual(submissions[0])
    await expect(fallback).toBeVisible()
    await message.fill('Different content for the next submission.')
    await returnFromProjects(page)
    await expect(fallback).toHaveAttribute('href', /Different%20content/)
    await expect(page.locator('.form-status')).toBeEmpty()
    await send.click()
    await expect.poll(() => submissions.length).toBe(3)
    expect(submissions[2].submissionId).not.toBe(submissions[0].submissionId)
  })
}
