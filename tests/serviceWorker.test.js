import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const source = readFileSync(new URL('../src/lib/registerServiceWorker.js', import.meta.url), 'utf8')
  .replace('import.meta.env.PROD', 'true')
  .replaceAll('export ', '')

async function openTab(controller = null, waiting = null) {
  const registration = Object.assign(new EventTarget(), { waiting })
  const serviceWorker = Object.assign(new EventTarget(), { controller, register: async () => registration })
  const window = new EventTarget()
  let reloads = 0
  let apply
  window.location = { reload: () => { reloads++ } }
  window.addEventListener('portfolio:sw-update', event => { apply = event.detail.apply })
  runInNewContext(`${source}\nregisterServiceWorker()`, { navigator: { serviceWorker }, window, CustomEvent })
  window.dispatchEvent(new Event('load'))
  await new Promise(resolve => setImmediate(resolve))
  return {
    registration,
    get reloads() { return reloads },
    get apply() { return apply },
    claim(worker) {
      serviceWorker.controller = worker
      serviceWorker.dispatchEvent(new Event('controllerchange'))
    },
  }
}

test('a first visit skips the initial claim but can refresh once for a later update', async () => {
  const tab = await openTab()
  tab.claim({})
  assert.equal(tab.reloads, 0)
  const messages = []
  const update = Object.assign(new EventTarget(), { postMessage: message => messages.push(message) })
  tab.registration.installing = update
  tab.registration.dispatchEvent(new Event('updatefound'))
  tab.registration.waiting = update
  update.state = 'installed'
  update.dispatchEvent(new Event('statechange'))
  tab.apply()
  assert.deepEqual(messages, ['SKIP_WAITING'])
  assert.equal(tab.reloads, 0)
  tab.claim(update)
  tab.claim(update)
  assert.equal(tab.reloads, 1)
})

test('accepting an update reloads only the requesting tab and leaves the other banner usable', async () => {
  const update = { postMessage() {} }
  const first = await openTab({}, update)
  const other = await openTab({}, update)
  first.apply()
  for (const tab of [first, other]) {
    tab.registration.waiting = null
    tab.claim(update)
  }
  assert.equal(first.reloads, 1)
  assert.equal(other.reloads, 0)
  other.apply()
  assert.equal(other.reloads, 1)
})
