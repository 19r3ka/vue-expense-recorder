import { describe, expect, it } from 'vitest'
import { ExpenseV4Schema } from '@/schemas/expense.v4.schema'

const valid = {
  id: '11111111-1111-4111-8111-111111111111',
  version: 1,
  created_at: '2026-01-15T12:00:00.000Z',
  updated_at: '2026-01-15T12:00:00.000Z',
  deleted_at: null,
  occurred_on: '2026-01-15',
  amount_original: 1500,
  currency: 'XOF',
  category: 'Food',
  category_source: 'manual',
  place_id: null,
  place_label_override: null,
  location: null,
  note: null
}

describe('ExpenseV4Schema', () => {
  it('accepts a valid record', () => {
    expect(ExpenseV4Schema.safeParse(valid).success).toBe(true)
  })

  it('rejects invalid records', () => {
    expect(ExpenseV4Schema.safeParse({ ...valid, amount_original: 15.5 }).success).toBe(false)
    expect(ExpenseV4Schema.safeParse({ ...valid, currency: 'XO' }).success).toBe(false)
    expect(ExpenseV4Schema.safeParse({ ...valid, occurred_on: '15/01/2026' }).success).toBe(false)
    expect(ExpenseV4Schema.safeParse({ ...valid, category: 'Nope' }).success).toBe(false)
  })
})
