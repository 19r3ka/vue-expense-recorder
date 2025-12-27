import { storeToRefs } from 'pinia'
import { useAnalyticsStore } from '@/stores/analytics'

export function useDashboardAnalytics() {
  const analyticsStore = useAnalyticsStore()
  const {
    currentMonthSummary,
    previousMonthSummary,
    activeSummary,
    categoryDistribution,
    selectedPeriod
  } = storeToRefs(analyticsStore)

  return {
    currentMonthSummary,
    previousMonthSummary,
    activeSummary,
    categoryDistribution,
    selectedPeriod,
    simulateImpulse: analyticsStore.simulateImpulse
  }
}
