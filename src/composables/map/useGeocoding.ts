import { ref } from 'vue'
import type { GeoLocation } from '@/types/location'
import { db } from '@/db/dexie'

const DEFAULT_API_BASE = 'https://pidev.tail321bb0.ts.net'
const REQUEST_TIMEOUT_MS = 8000
const SETUP_MESSAGE = 'Geocoding not set up'

interface GeocodeItem {
  latitude?: number
  longitude?: number
  label?: string
  lat?: string
  lon?: string
  display_name?: string
}

async function getToken(): Promise<string | null> {
  try {
    const rows = await db.device.toArray()
    const row = rows.find(
      (candidate) =>
        typeof candidate.sync_token === 'string' && candidate.sync_token.trim().length > 0
    )
    return row?.sync_token?.trim() ?? null
  } catch {
    return null
  }
}

async function fetchWithTimeout(url: string, options: RequestInit): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

export function useGeocoding() {
  const suggestions = ref<GeoLocation[]>([])
  const isLoading = ref(false)
  const setupMessage = ref<string | null>(null)
  const searchCache = new Map<string, GeoLocation[]>()
  const reverseCache = new Map<string, string>()

  const apiBase = (import.meta.env.VITE_API_BASE || DEFAULT_API_BASE).replace(/\/$/, '')

  const search = async (query: string): Promise<GeoLocation[]> => {
    if (!query || query.length < 3) {
      suggestions.value = []
      return []
    }
    const token = await getToken()
    if (!token) {
      suggestions.value = []
      setupMessage.value = SETUP_MESSAGE
      return []
    }
    setupMessage.value = null

    const key = query.trim().toLowerCase()
    const cached = searchCache.get(key)
    if (cached) {
      suggestions.value = cached
      return cached
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      suggestions.value = []
      return []
    }

    isLoading.value = true
    try {
      const response = await fetchWithTimeout(
        `${apiBase}/geocode/search?q=${encodeURIComponent(query)}`,
        {
          headers: {
            'User-Agent': 'VueExpenseRecorder/1.0',
            authorization: `Bearer ${token}`
          }
        }
      )
      if (response.status === 401) setupMessage.value = SETUP_MESSAGE
      if (!response.ok) throw new Error(`geocode proxy HTTP ${response.status}`)
      const data = (await response.json()) as { results?: GeocodeItem[] } | GeocodeItem[]
      const list = Array.isArray(data) ? data : data.results ?? []
      const mapped = list
        .map((item) => ({
          latitude: Number(item.latitude ?? item.lat),
          longitude: Number(item.longitude ?? item.lon),
          label: String(item.label ?? item.display_name ?? '')
        }))
        .filter((item) => Number.isFinite(item.latitude) && Number.isFinite(item.longitude))
      searchCache.set(key, mapped)
      suggestions.value = mapped
      return mapped
    } catch (err) {
      console.error('Search failed:', err)
      suggestions.value = []
      return []
    } finally {
      isLoading.value = false
    }
  }

  const reverseGeocode = async (lat: number, lon: number): Promise<string> => {
    const token = await getToken()
    if (!token) {
      setupMessage.value = SETUP_MESSAGE
      return ''
    }
    setupMessage.value = null

    const key = `${lat},${lon}`
    const cached = reverseCache.get(key)
    if (cached !== undefined) return cached
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return ''

    try {
      const response = await fetchWithTimeout(`${apiBase}/geocode/reverse?lat=${lat}&lon=${lon}`, {
        headers: {
          'User-Agent': 'VueExpenseRecorder/1.0',
          authorization: `Bearer ${token}`
        }
      })
      if (response.status === 401) setupMessage.value = SETUP_MESSAGE
      if (!response.ok) throw new Error(`geocode proxy HTTP ${response.status}`)
      const data = (await response.json()) as { label?: string; display_name?: string }
      const label = data.label ?? data.display_name ?? ''
      reverseCache.set(key, label)
      return label
    } catch (err) {
      console.error('Reverse geocode failed:', err)
      return ''
    }
  }

  return {
    suggestions,
    isLoading,
    setupMessage,
    search,
    reverseGeocode
  }
}
