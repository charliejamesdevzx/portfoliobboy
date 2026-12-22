import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { resumeUrl } from '../src/data/portfolioData.js'

test('the historical November resume remains intact', () => {
  const sourcePath = resolve(process.cwd(), 'ABEJO_CHARLIE_JAMES_RESUME.pdf')
  const digest = createHash('sha256').update(readFileSync(sourcePath)).digest('hex')

  assert.equal(resumeUrl, '/charlie-james-abejo-resume.pdf')
  assert.equal(digest, 'a53b3741e520a559f07d8e812a91e68ee20c06697bdbc1dce0a0d2bb94759eef')
})

test('the public resume and export utility serve the revised hiring resume', () => {
  const revised = readFileSync(resolve(process.cwd(), 'public/charlie-james-abejo-resume.pdf'))
  assert.equal(revised.subarray(0, 5).toString(), '%PDF-')
  assert.match(readFileSync(resolve(process.cwd(), 'vite.config.js'), 'utf8'), /source: resolve\(process.cwd\(\), 'public\/charlie-james-abejo-resume.pdf'\)/)
  assert.match(readFileSync(resolve(process.cwd(), 'scripts/generate_resume.py'), 'utf8'), /'public' \/ 'charlie-james-abejo-resume.pdf'/)
})
