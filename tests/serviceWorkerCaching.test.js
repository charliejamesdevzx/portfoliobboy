import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

function worker({ cached, initialKeys = [], fetch = async () => new Response('network') } = {}) {
  const events = {}; const timers = new Map(); let skipped = 0; let writes = 0
  const deleted = []
  const cache = { match: async () => cached, add: async () => {}, put: async () => { writes++ }, keys: async () => initialKeys, delete: async key => { deleted.push(key) } }
  const caches = { open: async () => cache, keys: async () => [], delete: async () => {} }
  const self = { location: { origin: 'https://portfolio.example' }, addEventListener: (name, fn) => { events[name] = fn }, skipWaiting: () => { skipped++ }, registration: {}, clients: { claim: async () => {} } }
  runInNewContext(readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8'), {
    self, caches, fetch, URL, Response, Request, Headers, AbortController,
    setTimeout: (fn, ms) => { timers.set(fn, ms); return fn }, clearTimeout: id => timers.delete(id),
  })
  function send(request, preloadResponse) {
    const lifetime = []; let result
    events.fetch({ request, preloadResponse, respondWith: p => { result = p }, waitUntil: p => lifetime.push(p) })
    return { get result() { return result }, lifetime }
  }
  return { events, timers, send, deleted, get skipped() { return skipped }, get writes() { return writes } }
}

test('a pending navigation preload still falls back at the navigation deadline', async () => {
  const w = worker({ cached: new Response('offline shell') })
  const event = w.send({ method: 'GET', url: 'https://portfolio.example/', mode: 'navigate' }, new Promise(() => {}))
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(w.timers.size, 1)
  const [timer, delay] = [...w.timers.entries()][0]
  assert.equal(delay, 4000)
  timer()
  assert.equal(await (await event.result).text(), 'offline shell')
})

test('cached media refresh stays alive and failed fetches preserve cached content', async () => {
  const w = worker({ cached: new Response('old image'), fetch: async () => { throw new Error('offline') } })
  const event = w.send(new Request('https://portfolio.example/projects/autoflow/home.webp'))
  assert.equal(await (await event.result).text(), 'old image')
  assert.ok(event.lifetime.length > 0)
  await Promise.all(event.lifetime)
})

test('updates wait for explicit activation instead of reloading a visitor draft', async () => {
  const w = worker(); let install
  w.events.install({ waitUntil: p => { install = p } })
  await install
  assert.equal(w.skipped, 0)
  w.events.message({ data: 'SKIP_WAITING' })
  assert.equal(w.skipped, 1)
})

test('resume requests prefer fresh bytes while retaining an offline copy', async () => {
  let requestedCacheMode
  const w = worker({ cached: new Response('old resume'), fetch: async (request) => { requestedCacheMode = request.cache; return new Response('updated resume') } })
  const event = w.send(new Request('https://portfolio.example/charlie-james-abejo-resume.pdf'))
  assert.equal(await (await event.result).text(), 'updated resume')
  assert.equal(requestedCacheMode, 'no-cache')
  await Promise.all(event.lifetime)
  assert.equal(w.writes, 1)
})

test('the resume falls back to identical cached PDF bytes when the network rejects', async () => {
  const bytes = new Uint8Array([37, 80, 68, 70, 45, 0, 255])
  const w = worker({ cached: new Response(bytes, { headers: { 'Content-Type': 'application/pdf' } }), fetch: async () => { throw new TypeError('network unavailable') } })
  const event = w.send(new Request('https://portfolio.example/charlie-james-abejo-resume.pdf'))
  const response = await event.result
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('Content-Type'), 'application/pdf')
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), bytes)
  assert.equal(w.writes, 0)
})

test('navigation eviction preserves the permanent offline fallback documents', async () => {
  const fixed = ['/', '/offline.html', '/manifest.json', '/favicon.png']
  const runtime = Array.from({ length: 11 }, (_, index) => `/projects/project-${index}`)
  const initialKeys = [...fixed, ...runtime].map(path => new Request(`https://portfolio.example${path}`))
  const w = worker({ initialKeys })
  const event = w.send({ method: 'GET', url: 'https://portfolio.example/projects/project-10', mode: 'navigate' }, Promise.resolve(new Response('fresh page')))
  await event.result
  await Promise.all(event.lifetime)
  assert.equal(w.deleted.length, 1)
  assert.ok(w.deleted.every(key => !fixed.includes(new URL(key.url).pathname)))
})

test('stable font cache hits refresh bytes without disrupting the current render', async () => {
  let requestedCacheMode
  const w = worker({ cached: new Response('old font'), fetch: async request => {
    requestedCacheMode = request.cache
    return new Response('updated font')
  } })
  const event = w.send(new Request('https://portfolio.example/fonts/geist-sans-variable.woff2'))
  assert.equal(await (await event.result).text(), 'old font')
  await Promise.all(event.lifetime)
  assert.equal(requestedCacheMode, 'no-cache')
  assert.equal(w.writes, 1)
})

test('private responses never enter the offline media cache', async () => {
  const w = worker({ fetch: async () => new Response('private image', { headers: { 'Cache-Control': 'private, max-age=60' } }) })
  const event = w.send(new Request('https://portfolio.example/private-image.png'))
  assert.equal(await (await event.result).text(), 'private image')
  await Promise.all(event.lifetime)
  assert.equal(w.writes, 0)
})

test('hashed bundle cache hits avoid the network and APIs stay outside offline caches', async () => {
  let requests = 0
  const w = worker({ cached: new Response('hashed bundle'), fetch: async () => { requests++; return new Response('network') } })
  const bundle = w.send(new Request('https://portfolio.example/assets/index-a1b2c3d4.js'))
  assert.equal(await (await bundle.result).text(), 'hashed bundle')
  assert.equal(requests, 0)
  for (const path of ['/api/contact', '/api/analytics?asset=fake.woff2']) {
    const event = w.send(new Request(`https://portfolio.example${path}`))
    assert.equal(event.result, undefined)
    assert.equal(event.lifetime.length, 0)
  }
})

test('cached voice clips serve only the requested audio bytes without a network connection', async () => {
  const url = 'https://portfolio.example/assets/voice-abc123.mp3'
  for (const [range, expectedRange, bytes] of [
    ['bytes=0-0', '0-0', [0]],
    ['bytes=1-3', '1-3', [1, 2, 3]],
    ['bytes=3-', '3-4', [3, 255]],
    ['bytes=-2', '3-4', [3, 255]],
    ['bytes=4-99', '4-4', [255]],
    ['bytes=-99', '0-4', [0, 1, 2, 3, 255]],
  ]) {
    const cached = new Response(new Uint8Array([0, 1, 2, 3, 255]), { headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': '5' } })
    let requests = 0
    const w = worker({ cached, fetch: async () => { requests++; throw new Error('offline') } })
    const response = await w.send(new Request(url, { headers: { Range: range } })).result
    assert.equal(response.status, 206, range)
    assert.equal(response.headers.get('Content-Range'), `bytes ${expectedRange}/5`)
    assert.equal(response.headers.get('Content-Length'), String(bytes.length))
    assert.equal(response.headers.get('Content-Type'), 'audio/mpeg')
    assert.equal(response.headers.get('Accept-Ranges'), 'bytes')
    assert.deepEqual([...new Uint8Array(await response.arrayBuffer())], bytes)
    assert.equal(requests, 0)
    assert.equal(w.writes, 0)
  }
})

test('unsatisfiable audio ranges report the full length', async () => {
  for (const range of ['bytes=5-', 'bytes=-0']) {
    const w = worker({ cached: new Response('voice', { headers: { 'Content-Type': 'audio/mpeg' } }) })
    const response = await w.send(new Request('https://portfolio.example/assets/clip.mp3', { headers: { Range: range } })).result
    assert.equal(response.status, 416)
    assert.equal(response.headers.get('Content-Range'), 'bytes */5')
    assert.equal(await response.text(), '')
  }
})

test('a cold cache and complex audio ranges preserve the original request and never cache a partial response', async () => {
  const url = 'https://portfolio.example/assets/clip.mp3'
  for (const [headers, extra] of [
    [{ Range: 'bytes=1-2' }, null],
    [{ Range: 'bytes=1-2', 'If-Range': '"v1"' }, {}],
    [{ Range: 'bytes=1-2,4-5' }, {}],
    [{ Range: 'bytes=4-1' }, {}],
    [{ Range: 'bytes=1-2' }, { 'Content-Encoding': 'gzip' }],
  ]) {
    const request = new Request(url, { headers })
    const cached = extra && new Response('voice', { headers: { 'Content-Type': 'audio/mpeg', ...extra } })
    const w = worker({ cached, fetch: async received => {
      assert.equal(received, request)
      return new Response('origin', { status: 206 })
    } })
    const event = w.send(request)
    assert.equal(await (await event.result).text(), 'origin')
    await Promise.all(event.lifetime)
    assert.equal(w.writes, 0)
  }
})
