import { defineStore } from 'pinia'
import { ref } from 'vue'
import { defaultCurrencyCode } from '@/data/currencies'
import type { GeoLocation } from '@/types/location'

export const useSettingsStore = defineStore('settings', () => {
  const isFirstRun = ref(localStorage.getItem('isFirstRun') !== 'false')
  const defaultCurrency = ref(localStorage.getItem('defaultCurrency') || defaultCurrencyCode)

  const storedLocation = localStorage.getItem('lastKnownLocation')
  const lastKnownLocation = ref<GeoLocation | null>(
    storedLocation ? JSON.parse(storedLocation) : null
  )

  function completeOnboarding() {
    isFirstRun.value = false
    localStorage.setItem('isFirstRun', 'false')
  }

  function setDefaultCurrency(code: string) {
    defaultCurrency.value = code
    localStorage.setItem('defaultCurrency', code)
  }

  function setLastKnownLocation(location: GeoLocation) {
    lastKnownLocation.value = location
    localStorage.setItem('lastKnownLocation', JSON.stringify(location))
  }

  return {
    isFirstRun,
    defaultCurrency,
    lastKnownLocation,
    completeOnboarding,
    setDefaultCurrency,
    setLastKnownLocation
  }
})
