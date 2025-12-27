import { setActivePinia, createPinia } from 'pinia'
import { useExpensesStore, calculateExpenseTotal } from '@/stores/expenses'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { db } from '@/db/dexie'
import type { Expense } from '@/schemas/expense.schema'

// Mock the DB module
vi.mock('@/db/dexie', () => ({
  db: {
    expenses: {
      add: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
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

  describe('fetchExpenses', () => {
    it('handles database errors during fetch', async () => {
      const store = useExpensesStore()
      vi.mocked(db.expenses.toArray).mockRejectedValueOnce(new Error('Read error'))

      const result = await store.fetchExpenses()

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.type).toBe('database')
        expect(store.lastError?.type).toBe('database')
      }
      expect(store.isLoading).toBe(false)
    })

    it('sanitizes legacy data with invalid categories and currencies', async () => {
      const store = useExpensesStore()
      const legacyData = [
        {
          id: crypto.randomUUID(),
          userId: 'u1',
          description: 'Legacy',
          amount: 10,
          currency: 'INVALID', // Too long
          category: 'Invalid', // Not in enum
          date: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ]
      // @ts-expect-error - testing legacy data sanitization
      vi.mocked(db.expenses.toArray).mockResolvedValueOnce(legacyData)

      await store.fetchExpenses()

      expect(store.expenses[0].category).toBe('Other')
      expect(store.expenses[0].currency).toBe('USD')
    })

    it('returns error on unrecoverable data (non-object)', async () => {
      const store = useExpensesStore()
      // @ts-expect-error - testing invalid data
      vi.mocked(db.expenses.toArray).mockResolvedValueOnce(['not an object'])

      const result = await store.fetchExpenses()
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.message).toContain('Failed to fetch expenses')
      }
    })

    it('returns error on unrecoverable data (null)', async () => {
      const store = useExpensesStore()
      // @ts-expect-error - testing invalid data
      vi.mocked(db.expenses.toArray).mockResolvedValueOnce([null])

      const result = await store.fetchExpenses()
      expect(result.success).toBe(false)
    })

    it('returns error on unrecoverable data (number)', async () => {
      const store = useExpensesStore()
      // @ts-expect-error - testing invalid data
      vi.mocked(db.expenses.toArray).mockResolvedValueOnce([123])

      const result = await store.fetchExpenses()
      expect(result.success).toBe(false)
    })
  })

  describe('createExpense', () => {
    it('validates data before saving', async () => {
      const store = useExpensesStore()
      const invalidData = { amount: -50 } // Invalid amount

      const result = await store.createExpense(invalidData)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.type).toBe('validation')
      }
    })

    it('handles database errors during creation', async () => {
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
        updatedAt: new Date().toISOString(),
        items: [
          {
            id: crypto.randomUUID(),
            description: 'Item 1',
            category: 'Food',
            quantity: 1,
            unitPrice: 10,
            total: 10
          }
        ]
      }
      vi.mocked(db.expenses.add).mockRejectedValueOnce(new Error('Write error'))

      const result = await store.createExpense(validData)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.type).toBe('database')
      }
    })

    it('saves valid data', async () => {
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
        updatedAt: new Date().toISOString(),
        items: [
          {
            id: crypto.randomUUID(),
            description: 'Item 1',
            category: 'Food',
            quantity: 1,
            unitPrice: 10,
            total: 10
          }
        ]
      }
      vi.mocked(db.expenses.add).mockResolvedValueOnce(validData.id)

      const result = await store.createExpense(validData)

      expect(result.success).toBe(true)
      if (result.success) {
        expect(store.expenses).toHaveLength(1)
        expect(store.expenses[0].description).toBe('Test')
      }
    })

    it('saves valid data with location', async () => {
      const store = useExpensesStore()
      const validData = {
        id: crypto.randomUUID(),
        userId: 'u1',
        description: 'Test Map',
        amount: 10,
        currency: 'USD',
        category: 'Food',
        date: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        location: {
          latitude: 40.7128,
          longitude: -74.006,
          label: 'New York'
        },
        items: [
          {
            id: crypto.randomUUID(),
            description: 'Item 1',
            category: 'Food',
            quantity: 1,
            unitPrice: 10,
            total: 10
          }
        ]
      }
      vi.mocked(db.expenses.add).mockResolvedValueOnce(validData.id)

      const result = await store.createExpense(validData)

      expect(result.success).toBe(true)
      if (result.success) {
        expect(store.expenses[0].location?.label).toBe('New York')
      }
    })
  })

  describe('updateExpense', () => {
    it('validates data before updating', async () => {
      const store = useExpensesStore()
      // @ts-expect-error - testing invalid data
      const invalidExpense = { id: crypto.randomUUID(), amount: -10 }

      const result = await store.updateExpense(invalidExpense)
      expect(result.success).toBe(false)
    })

    it('handles database errors during update', async () => {
      const store = useExpensesStore()
      const validExpense = {
        id: crypto.randomUUID(),
        userId: 'u1',
        description: 'Test',
        amount: 10,
        currency: 'USD',
        category: 'Food',
        date: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        items: [
          {
            id: crypto.randomUUID(),
            description: 'Item 1',
            category: 'Food',
            quantity: 1,
            unitPrice: 10,
            total: 10
          }
        ]
      }
      vi.mocked(db.expenses.put).mockRejectedValueOnce(new Error('Update error'))

      const result = await store.updateExpense(validExpense)
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.type).toBe('database')
      }
    })

    it('updates list if expense already exists', async () => {
      const store = useExpensesStore()
      const id = crypto.randomUUID()
      const expense = {
        id,
        userId: 'u1',
        description: 'Old',
        amount: 10,
        currency: 'USD',
        category: 'Food',
        date: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        items: [
          {
            id: crypto.randomUUID(),
            description: 'Item 1',
            category: 'Food',
            quantity: 1,
            unitPrice: 10,
            total: 10
          }
        ]
      }
      store.expenses.push(expense)

      const updated = { ...expense, description: 'New' }
      vi.mocked(db.expenses.put).mockResolvedValueOnce(id)

      await store.updateExpense(updated)
      expect(store.expenses[0].description).toBe('New')
    })

    it('adds to list if expense does not exist during update', async () => {
      const store = useExpensesStore()
      const id = crypto.randomUUID()
      const expense = {
        id,
        userId: 'u1',
        description: 'Brand New',
        amount: 10,
        currency: 'USD',
        category: 'Food',
        date: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        items: [
          {
            id: crypto.randomUUID(),
            description: 'Item 1',
            category: 'Food',
            quantity: 1,
            unitPrice: 10,
            total: 10
          }
        ]
      }
      vi.mocked(db.expenses.put).mockResolvedValueOnce(id)

      await store.updateExpense(expense)
      expect(store.expenses).toHaveLength(1)
      expect(store.expenses[0].description).toBe('Brand New')
    })
  })

  describe('deleteExpense', () => {
    it('handles database errors during deletion', async () => {
      const store = useExpensesStore()
      const id = crypto.randomUUID()
      vi.mocked(db.expenses.delete).mockRejectedValueOnce(new Error('Delete error'))

      const result = await store.deleteExpense(id)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.type).toBe('database')
      }
    })

    it('removes expense from state on successful deletion', async () => {
      const store = useExpensesStore()
      const id = crypto.randomUUID()
      store.expenses.push({ id, description: 'To be deleted' } as unknown as Expense)

      vi.mocked(db.expenses.delete).mockResolvedValueOnce(undefined)

      const result = await store.deleteExpense(id)

      expect(result.success).toBe(true)
      expect(store.expenses).toHaveLength(0)
    })
  })

  describe('Item Management', () => {
    it('addExpenseItem returns error if expense not found', async () => {
      const store = useExpensesStore()
      // @ts-expect-error - testing non-existent expense
      const result = await store.addExpenseItem('non-existent', {})
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.message).toBe('Expense not found')
      }
    })

    it('removeExpenseItem returns error if expense not found', async () => {
      const store = useExpensesStore()
      const result = await store.removeExpenseItem('non-existent', crypto.randomUUID())
      expect(result.success).toBe(false)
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
      store.expenses.push(initialExpense)

      const newItem = {
        id: crypto.randomUUID(),
        description: 'New Item',
        category: 'Food',
        quantity: 2,
        unitPrice: 10,
        total: 20
      }
      vi.mocked(db.expenses.put).mockResolvedValueOnce(expenseId)

      const result = await store.addExpenseItem(expenseId, newItem)
      if (!result.success) {
        console.error('addExpenseItem failed:', result.error.message)
      }
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.amount).toBe(20)
      }
    })

    it('removeExpenseItem updates total', async () => {
      const store = useExpensesStore()
      const expenseId = crypto.randomUUID()
      const item1Id = crypto.randomUUID()
      const item2Id = crypto.randomUUID()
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
        items: [
          {
            id: item1Id,
            description: 'I1',
            category: 'Food',
            quantity: 1,
            unitPrice: 10,
            total: 10
          },
          {
            id: item2Id,
            description: 'I2',
            category: 'Food',
            quantity: 1,
            unitPrice: 10,
            total: 10
          }
        ]
      }
      store.expenses.push(initialExpense)
      vi.mocked(db.expenses.put).mockResolvedValueOnce(expenseId)

      const result = await store.removeExpenseItem(expenseId, item1Id)
      if (!result.success) {
        console.error('removeExpenseItem failed:', result.error.message)
      }
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.amount).toBe(10)
      }
    })
  })

  describe('calculateExpenseTotal', () => {
    it('returns 0 for empty or undefined items', () => {
      expect(calculateExpenseTotal([])).toBe(0)
      // @ts-expect-error - testing invalid input
      expect(calculateExpenseTotal(undefined)).toBe(0)
    })
  })
})
