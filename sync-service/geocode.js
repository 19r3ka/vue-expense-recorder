export function validateCoordinates(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  )
}

export function createGeocodeService({
  apiKey = '',
  providerUrl = 'https://nominatim.openstreetmap.org',
  fetchImpl = fetch,
  timeoutMs = 5000
} = {}) {
  const keyParam = apiKey ? `&key=${encodeURIComponent(apiKey)}` : ''

  async function request(url) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
      const response = await fetchImpl(url, {
        headers: { 'User-Agent': 'VueExpenseRecorder/1.0' },
        signal: controller.signal
      })
      if (!response.ok) throw new Error(`provider HTTP ${response.status}`)
      return await response.json()
    } finally {
      clearTimeout(timer)
    }
  }

  return {
    async search(query) {
      const q = String(query ?? '').trim()
      if (q.length < 3) {
        const error = new Error('invalid query')
        error.code = 'INVALID_QUERY'
        throw error
      }
      const data = await request(
        `${providerUrl.replace(/\/$/, '')}/search?format=json&q=${encodeURIComponent(q)}&limit=5${keyParam}`
      )
      const list = Array.isArray(data) ? data : []
      return list.map((item) => ({
        latitude: Number.parseFloat(item.lat),
        longitude: Number.parseFloat(item.lon),
        label: String(item.display_name ?? '')
      }))
    },
    async reverse(lat, lng) {
      if (!validateCoordinates(lat, lng)) {
        const error = new Error('invalid coordinates')
        error.code = 'INVALID_COORDS'
        throw error
      }
      const data = await request(
        `${providerUrl.replace(/\/$/, '')}/reverse?format=json&lat=${lat}&lon=${lng}${keyParam}`
      )
      return { label: typeof data?.display_name === 'string' ? data.display_name : '' }
    }
  }
}
