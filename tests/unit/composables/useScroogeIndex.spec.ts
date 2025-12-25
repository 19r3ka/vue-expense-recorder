import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useScroogeIndex } from '@/composables/useScroogeIndex'
import { Category } from '@/data/categories'
import { ref } from 'vue'

// 1. Mock the store modules BEFORE importing the composable that uses them
vi.mock('@/stores/expenses', () => ({
  useExpensesStore: vi.fn()
}))
vi.mock('@/stores/budgets', () => ({
  useBudgetsStore: vi.fn()
}))

// 2. Import the mocked versions
import { useExpensesStore } from '@/stores/expenses'
import { useBudgetsStore } from '@/stores/budgets'
import type { Expense, Budget } from '@/schemas/expense.schema'

// Mock Date to control "now"
const MOCK_DATE = new Date('2025-01-15T12:00:00Z') // Day 15 of 31 (48.3%)

describe('useScroogeIndex', () => {
  const mockExpenses = ref<Expense[]>([])
  const mockBudgets = ref<Budget[]>([])

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers()
    vi.setSystemTime(MOCK_DATE)

    mockExpenses.value = []
    mockBudgets.value = []

    vi.mocked(useExpensesStore).mockReturnValue({
      expenses: mockExpenses
    } as unknown as ReturnType<typeof useExpensesStore>)

    vi.mocked(useBudgetsStore).mockReturnValue({
      budgets: mockBudgets
    } as unknown as ReturnType<typeof useBudgetsStore>)
  })

  it('calculates perfect velocity score when under pace', () => {
    mockBudgets.value = [{ id: 'b1', categoryId: null, limit: 1000 }] as unknown as Budget[]
    mockExpenses.value = [
      { amount: 100, date: MOCK_DATE.toISOString(), category: Category.Food, items: [] }
    ] as unknown as Expense[]

    const { velocityScore } = useScroogeIndex()
    expect(velocityScore.value).toBe(100)
  })

  it('calculates decay velocity score when over pace', () => {
    mockBudgets.value = [{ id: 'b1', categoryId: null, limit: 1000 }]
    // Pace: 15/31 = 0.483. Burn: 800/1000 = 0.8.
    // Score = 100 * (0.483/0.8) = 60.48
    mockExpenses.value = [
      { amount: 800, date: MOCK_DATE.toISOString(), category: Category.Food, items: [] }
    ]

    const { velocityScore } = useScroogeIndex()
    expect(velocityScore.value).toBeCloseTo(60.48, 1)
  })

  it('calculates discipline score with category penalties', () => {
    mockBudgets.value = [
      { id: 'b1', categoryId: null, limit: 1000 },
      { id: 'b2', categoryId: Category.Food, limit: 100 }
    ]
    // Spend 150 on Food (50 over). 50/1000 = 0.05. Score = 100 - (0.05 * 150) = 92.5
    mockExpenses.value = [
      { amount: 150, date: MOCK_DATE.toISOString(), category: Category.Food, items: [] }
    ]

    const { disciplineScore } = useScroogeIndex()
    expect(disciplineScore.value).toBe(92.5)
  })

  it('calculates quality score based on essential spend', () => {
    mockExpenses.value = [
      { amount: 50, date: MOCK_DATE.toISOString(), category: Category.Food, items: [] }, // Essential
      { amount: 50, date: MOCK_DATE.toISOString(), category: Category.Entertainment, items: [] } // Discretionary
    ]

    const { qualityScore } = useScroogeIndex()
    expect(qualityScore.value).toBe(50)
  })
})
