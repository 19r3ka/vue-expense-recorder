import { describe, it, expect } from 'vitest'
import { aggregateMonthlyVitality } from '@/utils/math/scroogeAggregator'
import { Category } from '@/data/categories'
import type { Expense, Budget } from '@/schemas/expense.schema'

const MOCK_DATE = new Date('2025-01-15T12:00:00Z') // Mid month

describe('scroogeAggregator', () => {
  const mockExpenses = [
    { amount: 100, category: Category.Food, date: '2025-01-10T10:00:00Z', items: [] },
    { amount: 50, category: Category.Entertainment, date: '2025-01-12T10:00:00Z', items: [] }
  ] as unknown as Expense[]

  const mockBudgets = [
    { categoryId: null, limit: 1000 }, // Global
    { categoryId: Category.Food, limit: 50 } // Over budget
  ] as unknown as Budget[]

  it('aggregates monthly vitality correctly', () => {
    const result = aggregateMonthlyVitality(mockExpenses, mockBudgets, MOCK_DATE)

    expect(result.totalSpend).toBe(150)
    expect(result.burnRate).toBe(0.15)
    expect(result.isOverPace).toBe(false) // Pace is ~0.48, Burn is 0.15
    expect(result.topOverBudgetCategories).toHaveLength(1)
    expect(result.topOverBudgetCategories[0].name).toBe(Category.Food)
    expect(result.topOverBudgetCategories[0].variance).toBe(50)
  })

  it('handles zero global budget gracefully', () => {
    const result = aggregateMonthlyVitality(mockExpenses, [], MOCK_DATE)
    expect(result.burnRate).toBe(0)
    expect(result.grade).toBe('No Budget Set')
  })

  it('calculates over pace correctly', () => {
    const highExpenses = [
      { amount: 800, category: Category.Housing, date: '2025-01-02T10:00:00Z', items: [] }
    ] as unknown as Expense[]
    const result = aggregateMonthlyVitality(highExpenses, mockBudgets, MOCK_DATE)
    expect(result.isOverPace).toBe(true) // Burn 0.8 > Pace 0.48
  })

  it('identifies only the Top 3 over-budget categories', () => {
    const expenses = [
      { amount: 100, category: Category.Food },
      { amount: 100, category: Category.Entertainment },
      { amount: 100, category: Category.Transportation },
      { amount: 100, category: Category.Housing }
    ] as unknown as Expense[]
    const budgets = [
      { categoryId: null, limit: 1000 },
      { categoryId: Category.Food, limit: 10 }, // Var 90
      { categoryId: Category.Entertainment, limit: 20 }, // Var 80
      { categoryId: Category.Transportation, limit: 30 }, // Var 70
      { categoryId: Category.Housing, limit: 40 } // Var 60
    ] as unknown as Budget[]

    const result = aggregateMonthlyVitality(expenses, budgets, MOCK_DATE)
    expect(result.topOverBudgetCategories).toHaveLength(3)
    expect(result.topOverBudgetCategories[0].name).toBe(Category.Food)
    expect(result.topOverBudgetCategories[2].name).toBe(Category.Transportation)
  })
})
