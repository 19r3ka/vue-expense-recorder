import { ref } from 'vue'

export function useGeolocationMap() {
  const currentPosition = ref<{ latitude: number; longitude: number } | null>(null)
  const isLocating = ref(false)
  const error = ref<string | null>(null)

  const locate = () => {
    if (!navigator.geolocation) {
      error.value = 'Geolocation is not supported by your browser'
      return
    }

    isLocating.value = true
    navigator.geolocation.getCurrentPosition(
      (position) => {
        currentPosition.value = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        }
        isLocating.value = false
      },
      (err) => {
        error.value = err.message
        isLocating.value = false
      }
    )
  }

  const reverseGeocode = async (lat: number, lon: number): Promise<string> => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`
      )
      const data = await response.json()
      return data.display_name || ''
    } catch (e) {
      return ''
    }
  }

  return {
    currentPosition,
    isLocating,
    error,
    locate,
    reverseGeocode
  }
}
