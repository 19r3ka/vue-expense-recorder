import { describe, expect, it } from 'vitest'
import { toView } from '@/stores/expenses'
import type { ExpenseV4 } from '@/schemas/expense.v4.schema'

const base: ExpenseV4 = {
  id: '11111111-1111-4111-8111-111111111111',
  version: 1,
  created_at: '2026-01-15T12:00:00.000Z',
  updated_at: '2026-01-15T12:00:00.000Z',
  deleted_at: null,
  occurred_on: '2026-01-15',
  amount_original: 12345,
  currency: 'EUR',
  category: 'Food',
  category_source: 'manual',
  place_id: null,
  place_label_override: null,
  location: null,
  note: null
}

describe('toView', () => {
  it('converts XOF, EUR and USD minor units', () => {
    expect(toView({ ...base, amount_original: 1500, currency: 'XOF' }).amount).toBe(1500)
    expect(toView({ ...base, amount_original: 12345, currency: 'EUR' }).amount).toBe(123.45)
    expect(toView({ ...base, amount_original: 12345, currency: 'USD' }).amount).toBe(123.45)
  })
})
