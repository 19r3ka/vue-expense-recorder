import { describe, it, expect } from 'vitest'
import { useAutoCategorization } from '@/composables/useAutoCategorization'
import { Category } from '@/data/categories'

describe('useAutoCategorization', () => {
  const { predictCategory, deriveMainCategory } = useAutoCategorization()

  describe('predictCategory', () => {
    it('predicts known keywords', () => {
      expect(predictCategory('Uber Ride')).toBe(Category.Transportation)
      expect(predictCategory('Starbucks Coffee')).toBe(Category.Food)
      expect(predictCategory('Netflix Subscription')).toBe(Category.Entertainment)
    })

    it('returns null for unknown descriptions', () => {
      expect(predictCategory('Random expense')).toBeNull()
    })

    it('is case insensitive', () => {
      expect(predictCategory('uber')).toBe(Category.Transportation)
      expect(predictCategory('UBER')).toBe(Category.Transportation)
    })
  })

  describe('deriveMainCategory', () => {
    it('returns Other for empty items', () => {
      expect(deriveMainCategory([])).toBe(Category.Other)
    })

    it('returns category with highest total amount', () => {
      const items = [
        { category: Category.Food, total: 20 },
        { category: Category.Entertainment, total: 80 }
      ] as unknown as ExpenseItem[]
      expect(deriveMainCategory(items)).toBe(Category.Entertainment)
    })

    it('returns first category if tie (implementation detail but deterministic)', () => {
      const items = [
        { category: Category.Food, total: 50 },
        { category: Category.Entertainment, total: 50 }
      ] as unknown as ExpenseItem[]
      // Given Object.entries iteration order, usually insertion order, but keys are sorted?
      // Our logic just takes the first one that is > maxVal (initialized to -1).
      // If val > maxVal. 50 > -1 -> Food. 50 > 50 is false. So Food wins.
      expect(deriveMainCategory(items)).toBe(Category.Food)
    })
  })
})
