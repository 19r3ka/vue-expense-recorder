import { describe, expect, it } from 'vitest'
import { migrateExpenseV3 } from '@/db/migrations/v3ToV4'
import { ExpenseV4Schema } from '@/schemas/expense.v4.schema'
import fixtures from '../../fixtures/legacy-expenses.json'

describe('migrateExpenseV3', () => {
  it('maps valid fixture to schema', () => {
    const out = migrateExpenseV3(fixtures.valid)
    expect(ExpenseV4Schema.safeParse(out).success).toBe(true)
    expect(out).toMatchObject({
      id: fixtures.valid.id,
      version: 1,
      occurred_on: '2026-01-15',
      amount_original: 11,
      currency: 'XOF',
      category: 'Food',
      category_source: 'legacy',
      place_id: null,
      place_label_override: null,
      deleted_at: null
    })
    expect(out.items).toHaveLength(1)
  })

  it('maps legacy with items, uppercases currency and falls back unknown category', () => {
    const out = migrateExpenseV3(fixtures.legacyWithItems)
    expect(ExpenseV4Schema.safeParse(out).success).toBe(true)
    expect(out).toMatchObject({
      amount_original: 1250,
      currency: 'USD',
      category: 'Other',
      category_source: 'legacy'
    })
    expect(out.items).toEqual(fixtures.legacyWithItems.items)
  })

  it('maps legacy without items and never fabricates items', () => {
    const out = migrateExpenseV3(fixtures.legacyWithoutItems)
    expect(ExpenseV4Schema.safeParse(out).success).toBe(true)
    expect(out.amount_original).toBe(7)
    expect(out.items).toBeUndefined()
  })

  it('defaults missing currency to XOF', () => {
    const out = migrateExpenseV3({ ...fixtures.valid, currency: undefined })
    expect(out.currency).toBe('XOF')
  })

  it('maps label-only location to place_label_override', () => {
    const out = migrateExpenseV3({
      ...fixtures.valid,
      location: { label: 'Grand Marché' }
    })
    expect(out.place_id).toBeNull()
    expect(out.place_label_override).toBe('Grand Marché')
    expect(out.location).toBeNull()
  })

  it('takes date part of timestamped date', () => {
    const out = migrateExpenseV3({ ...fixtures.valid, date: '2026-02-03T22:45:00.000Z' })
    expect(out.occurred_on).toBe('2026-02-03')
  })
})
