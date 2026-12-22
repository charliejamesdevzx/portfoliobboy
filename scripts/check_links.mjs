// Request every external URL published in the site data and report dead ones.
// Run with: npm run check:links
import { readFile, readdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const SKIP = /^https:\/\/(schema\.org|www\.w3\.org)/
// LinkedIn answers automated requests with 999 even when the profile is public.
const isHealthy = status => (status >= 200 && status < 400) || status === 999

export function collectLinks(source) {
  return [...new Set(source.match(/https:\/\/[^\s'"`<>\\)${}]+/g) || [])].filter(url => !SKIP.test(url))
}

export async function checkLinks(urls, fetcher = fetch) {
  const results = await Promise.all(urls.map(async url => {
    try {
      const { status } = await fetcher(url, { redirect: 'follow', signal: AbortSignal.timeout(20_000) })
      return { url, status, ok: isHealthy(status) }
    } catch (error) {
      return { url, status: error.name, ok: false }
    }
  }))
  return results.filter(result => !result.ok)
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const files = (await readdir('src/data')).filter(name => name.endsWith('.js')).map(name => `src/data/${name}`)
  const source = (await Promise.all([...files, 'index.html'].map(path => readFile(path, 'utf8')))).join('\n')
  const urls = collectLinks(source)
  const dead = await checkLinks(urls)
  for (const { url, status } of dead) console.error(`${status}  ${url}`)
  console.log(`${urls.length - dead.length} of ${urls.length} links are reachable.`)
  if (dead.length) process.exitCode = 1
}
