import { setActivePinia, createPinia } from 'pinia'
import { useExpensesStore } from '@/stores/expenses'
import { describe, it, expect, beforeEach, vi } from 'vitest'

// Mock the DB module
vi.mock('@/db/dexie', () => ({
  db: {
    expenses: {
      add: vi.fn().mockResolvedValue('id'),
      orderBy: vi.fn().mockReturnThis(),
      reverse: vi.fn().mockReturnThis(),
      toArray: vi.fn().mockResolvedValue([])
    }
  }
}))

describe('Expenses Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('initializes with correct state', () => {
    const store = useExpensesStore()
    expect(store.expenses).toEqual([])
    expect(store.isLoading).toBe(false)
  })

  it('createExpense validates data before saving', async () => {
    const store = useExpensesStore()
    const invalidData = { amount: -50 } // Invalid amount

    const result = await store.createExpense(invalidData)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.type).toBe('validation')
    }
  })

  it('createExpense saves valid data', async () => {
    const store = useExpensesStore()
    const validData = {
      id: crypto.randomUUID(),
      userId: 'u1',
      description: 'Test',
      amount: 10,
      currency: 'USD',
      category: 'Food',
      date: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    const result = await store.createExpense(validData)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(store.expenses).toHaveLength(1)
      expect(store.expenses[0].description).toBe('Test')
    }
  })
})
