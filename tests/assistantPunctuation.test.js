import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createRenderServer } from './helpers/renderServer.js'

let server, answerQuestion
before(async () => {
  server = await createRenderServer({ envDir: 'tests' })
  ;({ answerQuestion } = await server.ssrLoadModule('/src/lib/assistantAnswers.js'))
})
after(async () => { await server?.close() })

test('Alex gives the same answer when a message ends with a full stop', () => {
  for (const message of ['Hi', 'I want his CV', 'Does he know Python', 'Does he know Node.js', 'Does he know n8n', 'Hi. I want his CV']) {
    const expected = answerQuestion(message)
    assert.deepEqual(answerQuestion(`${message}.`), expected, message)
    assert.deepEqual(answerQuestion(`${message}...`), expected, message)
  }
  assert.match(answerQuestion('I want his CV.').text, /résumé/)
  assert.match(answerQuestion('Does he know Python. I need it').text, /^Yes: Python/)
})

test('dots inside product names still match', () => {
  assert.match(answerQuestion('Does he know Node.js.').text, /^Yes: Node\.js/)
  assert.match(answerQuestion('Does he use Next.js?').text, /^Yes: Next\.js/)
  assert.ok(answerQuestion('Can he use make.com').actions.some(action => action.href === '/#automations'))
})
