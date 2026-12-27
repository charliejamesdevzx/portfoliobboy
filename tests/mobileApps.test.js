import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mobileApps } from '../src/data/mobileApps.js'
import { featuredProjects } from '../src/data/portfolioData.js'
import { caseStudies, getCaseStudyBySlug } from '../src/data/caseStudies.js'
import { getRouteMetadata } from '../src/data/routeMetadata.js'

test('all mobile apps are discoverable and have real local screenshots and case studies', () => {
  assert.deepEqual(mobileApps.map(app => app.id), ['zalio-mobile', 'zalio-train', 'hasti-mobile'])
  for (const app of mobileApps) {
    assert.ok(featuredProjects.some(project => project.id === app.id))
    assert.ok(app.screenshots.length >= 3)
    for (const screen of app.screenshots) {
      assert.ok(existsSync(`public${screen.src}`), screen.src)
      assert.ok(screen.width > 0 && screen.height > screen.width && screen.frame, `${screen.src} needs its real shape`)
    }
    const study = getCaseStudyBySlug(app.id)
    assert.equal(study.title, app.title)
    assert.equal(study.screenshots.length, app.screenshots.length)
    assert.ok(!getRouteMetadata(`/projects/${app.id}`).noindex)
  }
})

test('store links preserve the supplied Zalio URL and Train QA is labelled', () => {
  assert.ok(mobileApps[0].links.some(link => link.href.includes('id6826955941')))
  assert.ok(mobileApps[0].links.some(link => link.href.includes('com.zalio.app') && link.href.includes('ah=')))
  assert.match(mobileApps[1].mediaCaption, /simulator QA.*test data/i)
  assert.ok(mobileApps[1].links.every(link => !link.href.includes('store')))
})

test('the Hasti app states its release status and that its screens show made-up data', () => {
  const hasti = mobileApps.find(app => app.id === 'hasti-mobile')
  assert.match(hasti.releaseNote, /internal testing.*no public store release/i)
  assert.match(hasti.mediaCaption, /made-up business and leads/i)
  assert.deepEqual(hasti.links.map(link => link.href), ['https://hasti.com.au/'])
  assert.equal(new Set(mobileApps.map(app => app.securityReliability)).size, mobileApps.length)
})

test('case studies talk to visitors, not about the notes they were written from', () => {
  for (const study of caseStudies) {
    assert.doesNotMatch(JSON.stringify(study), /supplied|project record|not separately documented/i, study.slug)
  }
})
