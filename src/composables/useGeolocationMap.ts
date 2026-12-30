import { ref } from 'vue'
import { useGeocoding } from '@/composables/map/useGeocoding'

export function useGeolocationMap() {
  const currentPosition = ref<{ latitude: number; longitude: number } | null>(null)
  const isLocating = ref(false)
  const error = ref<string | null>(null)
  const { reverseGeocode } = useGeocoding()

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

  return {
    currentPosition,
    isLocating,
    error,
    locate,
    reverseGeocode
  }
}
