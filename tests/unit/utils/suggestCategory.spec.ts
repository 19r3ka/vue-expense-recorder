import { describe, expect, it } from 'vitest'
import { nextCategorySource, suggestCategory } from '@/utils/suggestCategory'
describe('suggestCategory', () => {
  const history = [
    { key: 'lunch', category: 'Food' },
    { key: 'lunch', category: 'Food' },
    { key: 'lunch', category: 'Personal' },
    { key: 'x', category: 'Invalid' }
  ]
  it('returns most frequent valid category or null', () => {
    expect(suggestCategory('Lunch', history)).toBe('Food')
    expect(suggestCategory('unknown', history)).toBeNull()
    expect(suggestCategory('x', history)).toBeNull()
    expect(
      suggestCategory('tie', [
        { key: 'tie', category: 'Food' },
        { key: 'tie', category: 'Personal' }
      ])
    ).toBeNull()
  })
  it('maps category_source on accept, reject, manual', () => {
    expect(nextCategorySource('manual', 'accept_suggestion')).toBe('rule')
    expect(nextCategorySource('manual', 'accept_ocr')).toBe('ocr')
    expect(nextCategorySource('rule', 'manual')).toBe('manual')
    expect(nextCategorySource('rule', 'reject_suggestion')).toBe('rule')
  })
})
