import test from 'node:test'
import assert from 'node:assert/strict'
import { checkLinks, collectLinks } from '../scripts/check_links.mjs'

test('collects unique links and reports only the dead ones', async () => {
  const urls = collectLinks("a: 'https://ok.test/', b: 'https://gone.test/x', c: 'https://ok.test/', d: 'https://down.test/', e: 'https://schema.org'")
  assert.deepEqual(urls, ['https://ok.test/', 'https://gone.test/x', 'https://down.test/'])
  const dead = await checkLinks(urls, async url => {
    if (url.includes('down')) throw new TypeError('fetch failed')
    return { status: url.includes('gone') ? 404 : 200 }
  })
  assert.deepEqual(dead.map(({ url, status }) => [url, status]), [['https://gone.test/x', 404], ['https://down.test/', 'TypeError']])
})
