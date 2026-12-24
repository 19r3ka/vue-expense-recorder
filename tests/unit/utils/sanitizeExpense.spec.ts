import { describe, expect, it } from 'vitest'
import { sanitizeExpense } from '@/utils/sanitizeExpense'
import fixtures from '../../fixtures/legacy-expenses.json'

describe('sanitizeExpense', () => {
  it('returns valid records unchanged', () => {
    expect(sanitizeExpense(fixtures.valid)).toEqual(fixtures.valid)
  })

  it('recovers a legacy record with items and invalid category/currency', () => {
    const result = sanitizeExpense(fixtures.legacyWithItems)

    expect(result).toEqual({
      ...fixtures.legacyWithItems,
      currency: 'USD',
      category: 'Other'
    })
  })

  it('fabricates one item for a legacy record without items', () => {
    const result = sanitizeExpense(fixtures.legacyWithoutItems)

    expect(result).toMatchObject({
      ...fixtures.legacyWithoutItems,
      category: 'Food',
      items: [
        {
          description: 'Coffee',
          category: 'Food',
          quantity: 1,
          unitPrice: 7,
          total: 7
        }
      ]
    })
    expect(result.items).toHaveLength(1)
    expect(result.items[0].id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    )
  })
})
