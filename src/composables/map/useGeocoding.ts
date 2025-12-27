import { ref } from 'vue'
import type { GeoLocation } from '@/types/location'

interface NominatimResult {
  lat: string
  lon: string
  display_name: string
}

export function useGeocoding() {
  const suggestions = ref<GeoLocation[]>([])
  const isLoading = ref(false)

  const search = async (query: string): Promise<GeoLocation[]> => {
    if (!query || query.length < 3) {
      suggestions.value = []
      return []
    }

    isLoading.value = true
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5`,
        {
          headers: {
            'User-Agent': 'VueExpenseRecorder/1.0'
          }
        }
      )
      const data = await response.json()

      const mapped = data.map((item: NominatimResult) => ({
        latitude: parseFloat(item.lat),
        longitude: parseFloat(item.lon),
        label: item.display_name
      }))

      suggestions.value = mapped
      return mapped
    } catch (err) {
      console.error('Search failed:', err)
      return []
    } finally {
      isLoading.value = false
    }
  }
  const reverseGeocode = async (lat: number, lon: number): Promise<string> => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`,
        {
          headers: {
            'User-Agent': 'VueExpenseRecorder/1.0'
          }
        }
      )
      const data = await response.json()
      return data.display_name || ''
    } catch (err) {
      console.error('Reverse geocode failed:', err)
      return ''
    }
  }

  return {
    suggestions,
    isLoading,
    search,
    reverseGeocode
  }
}
