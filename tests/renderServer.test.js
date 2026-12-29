import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveConfig } from 'vite'
import { createRenderServer } from './helpers/renderServer.js'

test('render tests use a separate Vite cache and open no HTTP server', async () => {
  const dev = await resolveConfig({}, 'serve')
  const server = await createRenderServer({ envDir: 'tests' })
  try {
    assert.notEqual(server.config.cacheDir, dev.cacheDir)
    assert.equal(server.httpServer, null)
  } finally {
    await server.close()
  }
})
