import { ref } from 'vue'
import type { GeoLocation } from '@/types/location'
import { db } from '@/db/dexie'

export function useLeafletMap() {
  const defaultCenter: [number, number] = [0, 0] // Global view fallback
  const zoom = ref(13)

  const getLastUsedLocation = async (): Promise<GeoLocation | null> => {
    try {
      // Get the most recent expense with a location
      const lastExpense = await db.expenses
        .filter((e) => !!e.location)
        .reverse()
        .sortBy('updatedAt')
        .then((results) => results[0])

      return lastExpense?.location || null
    } catch (err) {
      console.error('Failed to fetch last used location:', err)
      return null
    }
  }

  const getInitialCenter = async (currentCoords?: {
    latitude: number
    longitude: number
  }): Promise<[number, number]> => {
    if (currentCoords && isFinite(currentCoords.latitude) && isFinite(currentCoords.longitude)) {
      return [currentCoords.latitude, currentCoords.longitude]
    }

    const lastUsed = await getLastUsedLocation()
    if (lastUsed && isFinite(lastUsed.latitude) && isFinite(lastUsed.longitude)) {
      return [lastUsed.latitude, lastUsed.longitude]
    }

    return defaultCenter
  }

  return {
    zoom,
    getInitialCenter,
    getLastUsedLocation
  }
}
