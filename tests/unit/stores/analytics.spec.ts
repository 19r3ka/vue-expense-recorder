import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAnalyticsStore } from '@/stores/analytics'
import { useExpensesStore } from '@/stores/expenses'
import { useBudgetsStore } from '@/stores/budgets'
import { Category } from '@/data/categories'
import { ref } from 'vue'

// Mock Date
const MOCK_DATE = new Date('2025-01-15T12:00:00Z')

vi.mock('@/stores/expenses', () => ({
  useExpensesStore: vi.fn()
}))
vi.mock('@/stores/budgets', () => ({
  useBudgetsStore: vi.fn()
}))

describe('Analytics Store', () => {
  const mockExpenses = ref([])
  const mockBudgets = ref([])

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers()
    vi.setSystemTime(MOCK_DATE)

    mockExpenses.value = []
    mockBudgets.value = []

    vi.mocked(useExpensesStore).mockReturnValue({
      get expenses() {
        return mockExpenses.value
      }
    } as unknown as ReturnType<typeof useExpensesStore>)

    vi.mocked(useBudgetsStore).mockReturnValue({
      get budgets() {
        return mockBudgets.value
      }
    } as unknown as ReturnType<typeof useBudgetsStore>)
  })

  it('calculates current month summary correctly', () => {
    mockBudgets.value = [{ id: 'b1', categoryId: null, limit: 1000 }]
    mockExpenses.value = [
      { amount: 100, date: MOCK_DATE.toISOString(), category: Category.Food, items: [] }
    ]

    const store = useAnalyticsStore()
    expect(store.currentMonthSummary.totalSpend).toBe(100)
    expect(store.currentMonthSummary.burnRate).toBe(0.1)
    expect(store.currentMonthSummary.pace).toBeCloseTo(15 / 31, 2)
  })

  it('filters out expenses from other months', () => {
    mockExpenses.value = [
      { amount: 100, date: '2025-01-15T12:00:00Z', category: Category.Food, items: [] },
      { amount: 500, date: '2024-12-15T12:00:00Z', category: Category.Food, items: [] }
    ]

    const store = useAnalyticsStore()
    expect(store.currentMonthSummary.expenses).toHaveLength(1)
    expect(store.currentMonthSummary.totalSpend).toBe(100)
  })

  it('simulates expense without affecting state', () => {
    mockBudgets.value = [{ id: 'b1', categoryId: null, limit: 1000 }]
    mockExpenses.value = []

    const store = useAnalyticsStore()
    // Spend 900 on day 15 (Burn 0.9 vs Pace 0.48). This should drop grade.
    const result = store.simulateExpense(900, Category.Entertainment)

    expect(result.baseGrade).toBe('A+') // 0 spend
    expect(result.projectedGrade).not.toBe('A+')
    expect(mockExpenses.value).toHaveLength(0) // State unchanged
  })

  it('handles first day of month (zero pace)', () => {
    vi.setSystemTime(new Date('2025-01-01T00:00:00Z'))
    mockBudgets.value = [{ id: 'b1', categoryId: null, limit: 1000 }]
    mockExpenses.value = [
      { amount: 10, date: '2025-01-01T00:00:00Z', category: Category.Food, items: [] }
    ]

    const store = useAnalyticsStore()
    // Pace: 1/31. Burn: 10/1000 = 0.01.
    expect(store.currentMonthSummary.pace).toBeCloseTo(1 / 31, 3)
    expect(store.currentMonthSummary.burnRate).toBe(0.01)
  })
})
