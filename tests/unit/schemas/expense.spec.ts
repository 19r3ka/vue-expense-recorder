import { describe, it, expect } from 'vitest'
import { ExpenseSchema } from '@/schemas/expense.schema'

describe('ExpenseSchema', () => {
  it('validates a correct expense', () => {
    const validExpense = {
      id: crypto.randomUUID(),
      userId: 'user-1',
      description: 'Test Expense',
      amount: 100,
      currency: 'USD',
      category: 'Food',
      date: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [
        {
          id: crypto.randomUUID(),
          name: 'Item 1',
          quantity: 2,
          unitPrice: 50,
          total: 100
        }
      ]
    }
    const result = ExpenseSchema.safeParse(validExpense)
    expect(result.success).toBe(true)
  })

  it('fails if amount does not match items total', () => {
    const invalidExpense = {
      id: crypto.randomUUID(),
      userId: 'user-1',
      description: 'Test Expense',
      amount: 100,
      currency: 'USD',
      category: 'Food',
      date: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [
        {
          id: crypto.randomUUID(),
          name: 'Item 1',
          quantity: 1,
          unitPrice: 50,
          total: 50
        }
      ]
    }
    const result = ExpenseSchema.safeParse(invalidExpense)
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('must equal sum of items')
    }
  })

  it('fails if category is invalid', () => {
    const invalidExpense = {
      id: crypto.randomUUID(),
      userId: 'user-1',
      description: 'Test Expense',
      amount: 0,
      currency: 'USD',
      category: 'InvalidCategory',
      date: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    const result = ExpenseSchema.safeParse(invalidExpense)
    expect(result.success).toBe(false)
  })
  it('allows items with zero quantity', () => {
    const expenseData = {
      id: crypto.randomUUID(),
      userId: 'u1',
      description: 'Test',
      amount: 0,
      currency: 'USD',
      category: 'Food',
      date: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [{ id: crypto.randomUUID(), name: 'Free Item', quantity: 0, unitPrice: 10, total: 0 }]
    }
    const result = ExpenseSchema.safeParse(expenseData)
    expect(result.success).toBe(true)
  })

  it('allows empty items array', () => {
    const expenseData = {
      id: crypto.randomUUID(),
      userId: 'u1',
      description: 'Test',
      amount: 100, // Manual amount allowed if items empty
      currency: 'USD',
      category: 'Food',
      date: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: []
    }
    const result = ExpenseSchema.safeParse(expenseData)
    expect(result.success).toBe(true)
  })
})
