import { describe, expect, it, afterEach } from 'vitest'
import { openSyncDatabase } from './db.js'
import { createGeocodeService } from './geocode.js'
import { createSyncServer } from './server.js'

const cleanup = []
afterEach(async () => {
  for (const fn of cleanup.splice(0).reverse()) await fn()
})

const ORIGIN = 'https://19r3ka.github.io'
const TOKEN = 'test-token'

function jsonResponse(body) {
  return { ok: true, status: 200, json: async () => body }
}

async function startServer() {
  const db = openSyncDatabase()
  cleanup.push(async () => db.close())
  const geocode = createGeocodeService({
    providerUrl: 'https://provider.example',
    fetchImpl: async (url) =>
      jsonResponse(
        url.includes('/search')
          ? [{ lat: '6.13', lon: '1.22', display_name: 'Lome' }]
          : { display_name: 'Lome' }
      )
  })
  const server = createSyncServer({ db, token: TOKEN, geocode, logger: { log: () => {} } })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  cleanup.push(() => new Promise((resolve) => server.close(resolve)))
  return `http://127.0.0.1:${server.address().port}`
}

describe('C6 CORS preflight and origin headers', () => {
  it('answers OPTIONS preflight on geocode/events with 204 and exact headers', async () => {
    const base = await startServer()
    for (const path of ['/geocode/search', '/geocode/reverse', '/events']) {
      const response = await fetch(`${base}${path}`, {
        method: 'OPTIONS',
        headers: {
          origin: ORIGIN,
          'access-control-request-method': 'GET',
          'access-control-request-headers': 'authorization, content-type'
        }
      })
      expect(response.status).toBe(204)
      expect(response.headers.get('access-control-allow-origin')).toBe(ORIGIN)
      expect(response.headers.get('access-control-allow-methods')).toBe('GET, POST, OPTIONS')
      expect(response.headers.get('access-control-allow-headers')).toBe(
        'authorization, content-type'
      )
      expect(response.headers.get('access-control-allow-private-network')).toBe('true')
      expect(response.headers.get('access-control-max-age')).toBe('600')
      expect(response.headers.get('vary')).toContain('Origin')
    }
  })

  it('valid-token GET includes allow-origin; unknown origin gets none', async () => {
    const base = await startServer()
    const allowed = await fetch(`${base}/geocode/search?q=Lome`, {
      headers: { origin: ORIGIN, authorization: `Bearer ${TOKEN}` }
    })
    expect(allowed.status).toBe(200)
    expect(allowed.headers.get('access-control-allow-origin')).toBe(ORIGIN)

    const foreign = await fetch(`${base}/geocode/search?q=Lome`, {
      headers: { origin: 'https://evil.example', authorization: `Bearer ${TOKEN}` }
    })
    expect(foreign.status).toBe(200)
    expect(foreign.headers.get('access-control-allow-origin')).toBeNull()
  })

  it('unauthenticated GET still returns 401', async () => {
    const base = await startServer()
    const response = await fetch(`${base}/geocode/search?q=Lome`, {
      headers: { origin: ORIGIN }
    })
    expect(response.status).toBe(401)
    expect(response.headers.get('access-control-allow-origin')).toBe(ORIGIN)
  })
})
