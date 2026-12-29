import { defineStore } from 'pinia'
import { ref } from 'vue'
import { defaultCurrencyCode } from '@/data/currencies'
import type { GeoLocation } from '@/types/location'
import { db } from '@/db/dexie'

async function readSetting(key: string): Promise<string | null> {
  try {
    const row = await db.settings.get(key)
    return row?.value ?? null
  } catch {
    return null
  }
}

async function writeSetting(key: string, value: string): Promise<void> {
  try {
    await db.settings.put({ key, value })
  } catch {
    // keep in-memory value if Dexie unavailable in tests
  }
}

export const useSettingsStore = defineStore('settings', () => {
  const isFirstRun = ref(true)
  const defaultCurrency = ref(defaultCurrencyCode)
  const lastKnownLocation = ref<GeoLocation | null>(null)

  async function loadSettings() {
    const [firstRun, currency, location] = await Promise.all([
      readSetting('isFirstRun'),
      readSetting('defaultCurrency'),
      readSetting('lastKnownLocation')
    ])
    if (firstRun !== null) isFirstRun.value = firstRun !== 'false'
    if (currency) defaultCurrency.value = currency
    if (location) {
      try {
        lastKnownLocation.value = JSON.parse(location) as GeoLocation
      } catch {
        lastKnownLocation.value = null
      }
    }
  }

  void loadSettings()

  function completeOnboarding() {
    isFirstRun.value = false
    void writeSetting('isFirstRun', 'false')
  }

  function setDefaultCurrency(code: string) {
    defaultCurrency.value = code
    void writeSetting('defaultCurrency', code)
  }

  function setLastKnownLocation(location: GeoLocation) {
    lastKnownLocation.value = location
    void writeSetting('lastKnownLocation', JSON.stringify(location))
  }

  return {
    isFirstRun,
    defaultCurrency,
    lastKnownLocation,
    loadSettings,
    completeOnboarding,
    setDefaultCurrency,
    setLastKnownLocation
  }
})
