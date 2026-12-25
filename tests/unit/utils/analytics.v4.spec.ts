import { describe, expect, it } from 'vitest'
import {
  aggregateMonthlyVitality,
  calculateBurnStats,
  expenseBaseAmount
} from '@/utils/math/scroogeAggregator'
import { MissingRateError } from '@/utils/fx'
const rates = [{ currency: 'EUR', date: '2026-01-15', rate_micro: 500000000, updated_at: 'x' }]
const mk = (
  amount_original: number,
  currency: string,
  occurred_on = '2026-01-15',
  deleted_at: string | null = null
) =>
  ({
    id: crypto.randomUUID(),
    version: 1,
    created_at: '2026-01-15T00:00:00.000Z',
    updated_at: '2026-01-15T00:00:00.000Z',
    deleted_at,
    occurred_on,
    amount_original,
    currency,
    category: 'Food' as const,
    category_source: 'manual' as const,
    place_id: null,
    place_label_override: null,
    location: null,
    note: null
  }) as never
const budgets = [
  {
    id: 'b1',
    userId: 'u',
    categoryId: null,
    limit: 10000,
    period: 'MONTHLY',
    createdAt: 'x',
    updatedAt: 'x'
  }
] as never
describe('analytics v4', () => {
  it('aggregates multi-currency totals and excludes tombstones', () => {
    const rows = [
      mk(1000, 'XOF'),
      mk(100, 'EUR'),
      mk(9999, 'XOF', '2026-01-15', '2026-01-20T00:00:00.000Z')
    ]
    expect(expenseBaseAmount(rows[0], rates)).toBe(1000)
    expect(expenseBaseAmount(rows[1], rates)).toBe(500)
    expect(
      calculateBurnStats(rows as never, budgets, new Date('2026-01-15T12:00:00.000Z'), rates)
        .burnRate
    ).toBeCloseTo(0.15, 5)
    expect(
      aggregateMonthlyVitality(
        rows.filter((r) => !r.deleted_at) as never,
        budgets,
        new Date('2026-01-15T12:00:00.000Z'),
        rates
      ).totalSpend
    ).toBe(1500)
  })
  it('propagates missing rate', () => {
    expect(() => expenseBaseAmount(mk(100, 'GBP'), rates)).toThrow(MissingRateError)
  })
})
