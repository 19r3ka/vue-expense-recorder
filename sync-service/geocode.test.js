import { describe, expect, it, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { openSyncDatabase } from './db.js'
import { createGeocodeService, validateCoordinates } from './geocode.js'
import { createSyncServer } from './server.js'

const cleanup = []
afterEach(async () => {
  for (const fn of cleanup.splice(0).reverse()) await fn()
})

function response(body, ok = true, status = 200) {
  return { ok, status, json: async () => body }
}

async function startServer(geocode, token = 'test-token') {
  const db = openSyncDatabase()
  cleanup.push(async () => db.close())
  const server = createSyncServer({ db, token, geocode, logger: { log: () => {} } })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  cleanup.push(() => new Promise((resolve) => server.close(resolve)))
  return `http://127.0.0.1:${server.address().port}`
}

describe('C6.1 Pi geocoding proxy', () => {
  it('validates coordinates and query', () => {
    expect(validateCoordinates(6.13, 1.22)).toBe(true)
    expect(validateCoordinates(91, 0)).toBe(false)
    expect(validateCoordinates(0, 181)).toBe(false)
    expect(validateCoordinates(Number.NaN, 0)).toBe(false)
  })

  it('calls provider with credentials but strips key from responses', async () => {
    const secretKey = 'provider-secret-key'
    const calls = []
    const providerFetch = async (url) => {
      calls.push(url)
      if (url.includes('/search')) {
        return response([{ lat: '6.13', lon: '1.22', display_name: 'Lome, Togo' }])
      }
      return response({ display_name: 'Lome, Togo' })
    }
    const geocode = createGeocodeService({
      apiKey: secretKey,
      providerUrl: 'https://provider.example',
      fetchImpl: providerFetch
    })
    const base = await startServer(geocode)
    const headers = { authorization: 'Bearer test-token' }

    const search = await fetch(`${base}/geocode/search?q=Lome`, { headers })
    expect(search.status).toBe(200)
    const searchText = await search.text()
    expect(searchText).toContain('Lome, Togo')
    expect(searchText).not.toContain(secretKey)
    expect(calls[0]).toContain(secretKey)

    const reverse = await fetch(`${base}/geocode/reverse?lat=6.13&lon=1.22`, { headers })
    expect(reverse.status).toBe(200)
    const reverseText = await reverse.text()
    expect(reverseText).toContain('Lome, Togo')
    expect(reverseText).not.toContain(secretKey)
  })

  it('rejects invalid coordinates without provider call and hides provider errors', async () => {
    let calls = 0
    const geocode = createGeocodeService({
      apiKey: 'provider-secret-key',
      providerUrl: 'https://provider.example',
      fetchImpl: async () => {
        calls += 1
        return response({}, false, 500)
      }
    })
    const base = await startServer(geocode)
    const headers = { authorization: 'Bearer test-token' }
    const invalid = await fetch(`${base}/geocode/reverse?lat=999&lon=0`, { headers })
    expect(invalid.status).toBe(400)
    expect(calls).toBe(0)
    const failed = await fetch(`${base}/geocode/search?q=Paris`, { headers })
    expect(failed.status).toBe(502)
    const text = await failed.text()
    expect(text).not.toContain('provider-secret-key')
  })

  it('does not contain provider credentials in client source', () => {
    const source = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), '../src/composables/map/useGeocoding.ts'),
      'utf8'
    )
    expect(source).not.toContain('nominatim')
    expect(source).not.toContain('GEOCODE_API_KEY')
  })
})
