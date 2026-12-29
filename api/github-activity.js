import { ActivityUnavailable, getGitHubActivity } from '../server/githubActivity.js'

const CACHE_HEADERS = ['Cache-Control', 'CDN-Cache-Control', 'Vercel-CDN-Cache-Control']

function publicCache(currentYear, time) {
  // At midnight UTC on January 1, the default year and the allowed years change.
  const remaining = Math.floor((Date.UTC(currentYear + 1, 0, 1) - time) / 1000)
  if (remaining < 1) return 'no-store'
  const fresh = Math.min(3600, remaining)
  const stale = Math.min(3600, remaining - fresh)
  return `public, max-age=0, s-maxage=${fresh}, stale-while-revalidate=${stale}`
}

function requestedYear(req, currentYear) {
  const url = new URL(req.url || '/api/github-activity', 'https://bboy.agency')
  const params = url.searchParams
  if ([...params.keys()].some(key => key !== 'year') || params.getAll('year').length > 1) throw new Error('Invalid query')
  let value = params.get('year')
  if (req.query) {
    if (Object.keys(req.query).some(key => key !== 'year')) throw new Error('Invalid query')
    if (Object.hasOwn(req.query, 'year')) {
      if (typeof req.query.year !== 'string' || (value !== null && value !== req.query.year)) throw new Error('Invalid query')
      value = req.query.year
    }
  }
  if (value === null) return currentYear
  if (!/^\d{4}$/.test(value) || ![currentYear, currentYear - 1].includes(Number(value))) throw new Error('Invalid query')
  return Number(value)
}

export function createGitHubActivityHandler({ getActivity = getGitHubActivity, now = Date.now } = {}) {
  return async function handler(req, res) {
    for (const header of CACHE_HEADERS) res.setHeader(header, 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, nosnippet')
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    const send = (code, body) => {
      res.status(code)
      return req.method === 'HEAD' ? res.end() : res.json(body)
    }
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.setHeader('Allow', 'GET, HEAD')
      return send(405, { error: 'Method not allowed' })
    }
    const currentYear = new Date(now()).getUTCFullYear()
    let year
    try { year = requestedYear(req, currentYear) }
    catch { return send(400, { error: 'Invalid year query' }) }
    try {
      const activity = await getActivity(year)
      // A stale fallback retains its original timestamp and cannot gain an
      // additional CDN lifetime beyond the service's 24-hour maximum.
      if (!activity.stale) {
        const policy = publicCache(currentYear, now())
        for (const header of CACHE_HEADERS) res.setHeader(header, policy)
      }
      return send(200, activity)
    } catch (error) {
      if (error instanceof ActivityUnavailable) {
        const seconds = Math.ceil((error.retryAt - now()) / 1000)
        if (seconds > 0) res.setHeader('Retry-After', String(seconds))
      }
      return send(503, { error: 'GitHub activity is temporarily unavailable' })
    }
  }
}

export default createGitHubActivityHandler()
