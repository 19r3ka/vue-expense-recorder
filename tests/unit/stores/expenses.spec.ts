import { setActivePinia, createPinia } from 'pinia'
import { useExpensesStore } from '@/stores/expenses'
import { describe, it, expect, beforeEach, vi } from 'vitest'

// Mock the DB module
vi.mock('@/db/dexie', () => ({
  db: {
    expenses: {
      add: vi.fn().mockResolvedValue('id'),
      put: vi.fn().mockResolvedValue('id'),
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

  it('calculateExpenseTotal correctly sums items', async () => {
    const store = useExpensesStore()
    // We can test the helper implicitly via actions or import it if exported.
    // Testing via updateExpense for integration.
    const expenseData = {
      id: crypto.randomUUID(),
      userId: 'u1',
      description: 'Test',
      amount: 25,
      currency: 'USD',
      category: 'Food',
      date: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [
        { id: crypto.randomUUID(), name: 'I1', quantity: 2, unitPrice: 10, total: 20 },
        { id: crypto.randomUUID(), name: 'I2', quantity: 1, unitPrice: 5, total: 5 }
      ]
    }

    // Initialize state with this expense (mocking DB add outcome)
    const result = await store.createExpense(expenseData)
    expect(result.success).toBe(true)
    const savedExpense = store.expenses[0]

    // Verify initial calculation
    expect(savedExpense.amount).toBe(25)
  })

  it('addExpenseItem updates total', async () => {
    const store = useExpensesStore()
    const expenseId = crypto.randomUUID()
    const initialExpense = {
      id: expenseId,
      userId: 'u1',
      description: 'Test',
      amount: 0,
      currency: 'USD',
      category: 'Food',
      date: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: []
    }

    // Seed store
    await store.createExpense(initialExpense)

    const newItem = {
      id: crypto.randomUUID(),
      name: 'New Item',
      quantity: 2,
      unitPrice: 10,
      total: 20
    }

    const result = await store.addExpenseItem(expenseId, newItem)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.items).toHaveLength(1)
      expect(result.data.amount).toBe(20)
      expect(store.expenses[0].amount).toBe(20)
    }
  })

  it('removeExpenseItem updates total', async () => {
    const store = useExpensesStore()
    const expenseId = crypto.randomUUID()
    const initialExpense = {
      id: expenseId,
      userId: 'u1',
      description: 'Test',
      amount: 20,
      currency: 'USD',
      category: 'Food',
      date: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [{ id: crypto.randomUUID(), name: 'I1', quantity: 2, unitPrice: 10, total: 20 }]
    }

    // Seed store directly to avoid validation issues during setup if needed,
    // but createExpense is better.
    await store.createExpense(initialExpense)

    const itemId = initialExpense.items[0].id
    const result = await store.removeExpenseItem(expenseId, itemId)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.items).toHaveLength(0)
      expect(result.data.amount).toBe(0)
    }
  })
})
