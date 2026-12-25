import { describe, expect, it } from 'vitest'
import { monthTotals } from '@/utils/monthTotals'
import { MissingRateError } from '@/utils/fx'
import type { ExpenseV4 } from '@/schemas/expense.v4.schema'
const base: ExpenseV4 = {
  id: '11111111-1111-4111-8111-111111111111',
  version: 1,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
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
const rates = [
  { currency: 'EUR', date: '2026-01-15', rate_micro: 500000000, updated_at: 'x' },
  { currency: 'USD', date: '2026-01-15', rate_micro: 600000000, updated_at: 'x' }
]
describe('monthTotals', () => {
  it('sums XOF, EUR, USD in base minor and excludes tombstones', () => {
    const rows = [
      base,
      {
        ...base,
        id: '22222222-2222-4222-8222-222222222222',
        amount_original: 1250,
        currency: 'EUR'
      },
      {
        ...base,
        id: '33333333-3333-4333-8333-333333333333',
        amount_original: 1000,
        currency: 'USD'
      },
      {
        ...base,
        id: '44444444-4444-4444-8444-444444444444',
        deleted_at: '2026-01-20T00:00:00.000Z',
        amount_original: 9999
      }
    ]
    expect(monthTotals(rows, '2026-01', rates)).toBe(1500 + 6250 + 6000)
  })
  it('propagates missing rate', () => {
    expect(() => monthTotals([{ ...base, currency: 'GBP' }], '2026-01', rates)).toThrow(
      MissingRateError
    )
  })
})
