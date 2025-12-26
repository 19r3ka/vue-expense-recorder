import { describe, it, expect } from 'vitest'
import { calculateScroogeIndex, calculateBurnStats, calculateGrade } from '@/utils/math/analytics'
import { Category } from '@/data/categories'
import type { Expense, Budget } from '@/schemas/expense.schema'

const MOCK_DATE = new Date('2025-01-15T12:00:00Z')

describe('analytics math utils', () => {
  describe('calculateGrade', () => {
    it('maps scores to grades correctly', () => {
      expect(calculateGrade(98)).toBe('A+')
      expect(calculateGrade(94)).toBe('A')
      expect(calculateGrade(91)).toBe('A-')
      expect(calculateGrade(88)).toBe('B+')
      expect(calculateGrade(84)).toBe('B')
      expect(calculateGrade(81)).toBe('B-')
      expect(calculateGrade(78)).toBe('C+')
      expect(calculateGrade(74)).toBe('C')
      expect(calculateGrade(71)).toBe('C-')
      expect(calculateGrade(65)).toBe('D')
      expect(calculateGrade(50)).toBe('F')
    })
  })

  describe('calculateScroogeIndex', () => {
    it('calculates 100 for zero spend and valid budget', () => {
      const result = calculateScroogeIndex(
        [],
        [{ categoryId: null, limit: 1000 } as unknown as Budget],
        MOCK_DATE
      )
      expect(result.score).toBe(100)
    })

    it('calculates quality score with essential items correctly', () => {
      const expenses = [
        { amount: 100, category: Category.Housing, items: [] }, // Essential
        { amount: 100, category: Category.Entertainment, items: [] } // Discretionary
      ] as unknown as Expense[]
      const budgets = [{ categoryId: null, limit: 1000 } as unknown as Budget]

      const result = calculateScroogeIndex(expenses, budgets, MOCK_DATE)
      // Quality: 100/200 = 50%.
      expect(result.qualityScore).toBe(50)
    })

    it('calculates quality score using itemized data if present', () => {
      const expenses = [
        {
          amount: 100,
          category: Category.Food, // Essential
          items: [
            { total: 80, category: Category.Food }, // Essential
            { total: 20, category: Category.Entertainment } // Discretionary
          ]
        }
      ] as unknown as Expense[]
      const budgets = [{ categoryId: null, limit: 1000 } as unknown as Budget]

      const result = calculateScroogeIndex(expenses, budgets, MOCK_DATE)
      // Quality: 80/100 = 80%.
      expect(result.qualityScore).toBe(80)
    })
  })

  describe('calculateBurnStats', () => {
    it('returns zeroes if budget is missing', () => {
      const result = calculateBurnStats([], [], MOCK_DATE)
      expect(result.burnRate).toBe(0)
      expect(result.isOverPace).toBe(false)
    })

    it('calculates burn rate accurately', () => {
      const result = calculateBurnStats(
        [{ amount: 500 } as unknown as Expense],
        [{ categoryId: null, limit: 1000 } as unknown as Budget],
        MOCK_DATE
      )
      expect(result.burnRate).toBe(0.5)
    })
  })
})
