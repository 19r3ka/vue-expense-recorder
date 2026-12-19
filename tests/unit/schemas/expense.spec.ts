import { describe, it, expect } from 'vitest'
import { ExpenseSchema, ExpenseItemSchema, CategorySchema } from '@/schemas/expense.schema'
import { CATEGORIES } from '@/data/categories'

const uuid = () => crypto.randomUUID()

describe('ExpenseSchema Integrity', () => {
  it('validates that item total equals quantity * unitPrice', () => {
    const validItem = {
      id: uuid(),
      description: 'Test Item',
      category: 'Food',
      quantity: 2,
      unitPrice: 10,
      total: 20
    }
    expect(ExpenseItemSchema.safeParse(validItem).success).toBe(true)

    const invalidItem = { ...validItem, total: 15 }
    expect(ExpenseItemSchema.safeParse(invalidItem).success).toBe(false)
  })

  it('validates that transaction amount equals sum of item totals', () => {
    const item1 = {
      id: uuid(),
      description: 'Item 1',
      category: 'Food',
      quantity: 1,
      unitPrice: 10,
      total: 10
    }
    const item2 = {
      id: uuid(),
      description: 'Item 2',
      category: 'Food',
      quantity: 2,
      unitPrice: 5,
      total: 10
    }

    const validExpense = {
      id: uuid(),
      userId: 'user1',
      description: 'Test Expense',
      amount: 20, // 10 + 10
      currency: 'USD',
      category: 'Food',
      date: new Date().toISOString(),
      items: [item1, item2],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    expect(ExpenseSchema.safeParse(validExpense).success).toBe(true)

    const invalidExpense = { ...validExpense, amount: 25 }
    const result = ExpenseSchema.safeParse(invalidExpense)
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('Transaction amount must equal sum')
    }
  })
})

describe('CategorySchema single source', () => {
  it('accepts every CATEGORIES label and rejects unknown values', () => {
    for (const category of CATEGORIES) {
      expect(CategorySchema.safeParse(category).success).toBe(true)
    }
    expect(CategorySchema.safeParse('NotACategory').success).toBe(false)
  })
})
