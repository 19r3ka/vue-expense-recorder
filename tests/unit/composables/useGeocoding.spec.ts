import { describe, expect, it, vi, beforeEach } from 'vitest'
import { useGeocoding } from '@/composables/map/useGeocoding'

const mocks = vi.hoisted(() => ({
  toArray: vi.fn(async () => [{ id: 'dev-1', created_at: 'x', sync_token: 'phone-token' }])
}))

vi.mock('@/db/dexie', () => ({
  db: { device: { toArray: mocks.toArray } }
}))

const jsonResponse = (body: unknown, ok = true, status = 200) => ({
  ok,
  status,
  json: async () => body
})

describe('C6.2 useGeocoding proxy client', () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.restoreAllMocks()
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    Object.defineProperty(navigator, 'onLine', { value: true, configurable: true })
  })

  it('uses the proxy for search, includes bearer token, and caches hits', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ results: [{ latitude: 6.13, longitude: 1.22, label: 'Lome' }] })
    )
    const geocoding = useGeocoding()
    const first = await geocoding.search('Lome')
    const second = await geocoding.search('Lome')

    expect(first).toEqual([{ latitude: 6.13, longitude: 1.22, label: 'Lome' }])
    expect(second).toEqual(first)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toContain('/geocode/search?q=Lome')
    expect(options.headers.authorization).toBe('Bearer phone-token')
  })

  it('returns empty fallback on provider error and reverse success works', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: 'down' }, false, 502))
    const geocoding = useGeocoding()
    expect(await geocoding.search('Paris')).toEqual([])

    fetchMock.mockResolvedValueOnce(jsonResponse({ label: 'Lome, Togo' }))
    expect(await geocoding.reverseGeocode(6.13, 1.22)).toBe('Lome, Togo')
    consoleSpy.mockRestore()
  })

  it('does not send a request with no token and shows setup message', async () => {
    mocks.toArray.mockResolvedValueOnce([])
    const geocoding = useGeocoding()
    expect(await geocoding.search('Lome')).toEqual([])
    expect(fetchMock).not.toHaveBeenCalled()
    expect(geocoding.setupMessage.value).toBe('Geocoding not set up')
    expect(geocoding.suggestions.value).toEqual([])
  })

  it('returns empty without network when offline', async () => {
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true })
    const geocoding = useGeocoding()
    expect(await geocoding.search('Lome')).toEqual([])
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('times out and falls back gracefully', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.useFakeTimers()
    fetchMock.mockImplementation((_url, options) => {
      return new Promise((_resolve, reject) => {
        options.signal.addEventListener('abort', () => reject(new Error('aborted')))
      })
    })
    const geocoding = useGeocoding()
    const pending = geocoding.search('Berlin')
    await vi.advanceTimersByTimeAsync(8000)
    await expect(pending).resolves.toEqual([])
    vi.useRealTimers()
    consoleSpy.mockRestore()
  })
})
