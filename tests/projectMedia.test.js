import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createRenderServer } from './helpers/renderServer.js'

test('the closed homepage archive keeps its navigation targets without mounting media', async () => {
  const server = await createRenderServer()
  try {
    const { default: ProjectCollection } = await server.ssrLoadModule('/src/components/ProjectCollection.jsx')
    const { default: Projects } = await server.ssrLoadModule('/src/components/Projects.jsx')
    const archive = renderToStaticMarkup(createElement(ProjectCollection))
    for (const id of ['projects', 'momentum-work', 'live-projects']) assert.ok(archive.includes(`id="${id}"`))
    assert.doesNotMatch(archive, /<img\b/)
    assert.match(renderToStaticMarkup(createElement(Projects)), /<img\b[^>]+src="\/projects\//)
  } finally {
    await server.close()
  }
})
