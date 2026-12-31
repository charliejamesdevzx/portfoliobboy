import { expect, test } from '@playwright/test'

// Stands in for YouTube's iframe API: like the real one, it replaces the host
// element with a frame and drives the page through its event callbacks.
const youtubeApi = `
  window.playerCalls = []
  window.YT = { Player: class {
    constructor(host, { events }) {
      this.events = events
      this.frame = document.createElement('iframe')
      this.frame.dataset.testid = 'youtube-player'
      host.replaceWith(this.frame)
      setTimeout(() => events.onReady({ target: this }))
    }
    report(name, data) { window.playerCalls.push(name); if (this.frame.isConnected) this.events.onStateChange({ data }) }
    playVideo() { this.report('play', 1) }
    pauseVideo() { this.report('pause', 2) }
    setVolume() {} mute() {} unMute() {} getVideoData() { return null }
    destroy() { this.frame.remove() }
  } }
  window.onYouTubeIframeAPIReady?.()`

test('music pauses for the arcade and still works afterwards', async ({ page }) => {
  await page.route('https://www.youtube.com/iframe_api', route => route.fulfill({ contentType: 'text/javascript', body: youtubeApi }))
  await page.goto('/lab')
  await page.getByRole('button', { name: 'Open optional music player' }).click()
  const player = page.getByRole('region', { name: 'Optional music player' })
  const frame = page.getByTestId('youtube-player')
  await expect(frame).toBeAttached()
  await player.getByRole('button', { name: 'Play music' }).click()
  await expect(player.getByRole('button', { name: 'Pause music' })).toBeVisible()

  await page.getByRole('button', { name: 'Enter interactive lab', exact: true }).click()
  await expect(player).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => window.playerCalls.at(-1))).toBe('pause')
  await page.getByRole('button', { name: 'Exit arcade and return to portfolio' }).click()

  await expect(frame).toBeAttached()
  await player.getByRole('button', { name: 'Play music' }).click()
  await expect(player.getByRole('button', { name: 'Pause music' })).toBeVisible()
})
