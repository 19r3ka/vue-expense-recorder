import { describe, it, expect, vi, beforeEach } from 'vitest'
import { CATEGORIES } from '@/data/categories'
import { ExpenseSchema } from '@/schemas/expense.schema'
import {
  DEFAULT_SEED_COUNT,
  MAX_SEED_COUNT,
  SEED_CURRENCIES,
  SEED_USER_ID,
  generateSeedExpenses,
  seedExpenses
} from '@/db/seed'

const mocks = vi.hoisted(() => ({
  filterPredicate: null as ((expense: { userId: string }) => boolean) | null,
  deleteSeedRows: vi.fn(),
  bulkAdd: vi.fn(),
  transaction: vi.fn()
}))

vi.mock('@/db/dexie', () => ({
  db: {
    expenses: {
      filter: vi.fn((predicate: (expense: { userId: string }) => boolean) => {
        mocks.filterPredicate = predicate
        return { delete: mocks.deleteSeedRows }
      }),
      bulkAdd: mocks.bulkAdd
    },
    transaction: mocks.transaction
  }
}))

const fixedNow = new Date('2026-12-23T12:00:00.000Z')

describe('expense seeding', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.transaction.mockImplementation(async (_mode, _table, callback) => callback())
    mocks.deleteSeedRows.mockResolvedValue(0)
    mocks.bulkAdd.mockResolvedValue('bulk-id')
  })

  it('generates at least 100 valid expenses covering all categories', () => {
    const expenses = generateSeedExpenses({ now: fixedNow })

    expect(expenses).toHaveLength(DEFAULT_SEED_COUNT)
    expect(expenses.length).toBeGreaterThanOrEqual(100)
    expect(new Set(expenses.map((e) => e.id)).size).toBe(expenses.length)
    expect(new Set(expenses.map((e) => e.category))).toEqual(new Set(CATEGORIES))
    expect(expenses.every((e) => e.userId === SEED_USER_ID)).toBe(true)
    expect(expenses.every((e) => e.currency === 'XOF')).toBe(true)

    for (const expense of expenses) {
      expect(ExpenseSchema.safeParse(expense).success).toBe(true)
      const itemSum = expense.items.reduce((sum, item) => sum + item.total, 0)
      expect(Math.abs(expense.amount - itemSum)).toBeLessThan(0.01)
      expect(expense.items.length).toBeGreaterThanOrEqual(1)
      expect(expense.items.length).toBeLessThanOrEqual(3)
      const date = new Date(expense.date).getTime()
      expect(date).toBeLessThanOrEqual(fixedNow.getTime())
      expect(date).toBeGreaterThanOrEqual(fixedNow.getTime() - 91 * 24 * 60 * 60 * 1000)
    }

    const located = expenses.filter((e) => Boolean(e.location))
    expect(located.length).toBeGreaterThanOrEqual(50)
    expect(
      new Set(located.map((e) => `${e.location!.latitude},${e.location!.longitude}`)).size
    ).toBeGreaterThan(20)
  })

  it('generates random non-XOF currencies when requested', () => {
    const expenses = generateSeedExpenses({ now: fixedNow, randomCurrencies: true })

    expect(expenses).toHaveLength(DEFAULT_SEED_COUNT)
    expect(expenses.every((e) => e.currency !== 'XOF')).toBe(true)
    expect(expenses.every((e) => new Set<string>(SEED_CURRENCIES).has(e.currency))).toBe(true)
    expect(new Set(expenses.map((e) => e.currency)).size).toBeGreaterThan(1)
    expect(expenses.every((e) => ExpenseSchema.safeParse(e).success)).toBe(true)
  })

  it('supports custom counts and is deterministic for content with the same seed', () => {
    const a = generateSeedExpenses({ count: 7, now: fixedNow, seed: 42 })
    const b = generateSeedExpenses({ count: 7, now: fixedNow, seed: 42 })

    expect(a).toHaveLength(7)
    const stripIds = (expenses: typeof a) =>
      expenses.map(({ id: _id, items, ...rest }) => ({
        ...rest,
        items: items.map(({ id: _itemId, ...item }) => item)
      }))
    expect(stripIds(a)).toEqual(stripIds(b))
    expect(generateSeedExpenses({ count: 99999, now: fixedNow })).toHaveLength(MAX_SEED_COUNT)
  })

  it('replaces only previous seed-user rows and writes the new batch', async () => {
    const result = await seedExpenses({ count: 10, now: fixedNow })

    expect(result).toHaveLength(10)
    expect(mocks.transaction).toHaveBeenCalledTimes(1)
    expect(mocks.filterPredicate).toBeTypeOf('function')
    expect(mocks.filterPredicate!({ userId: SEED_USER_ID })).toBe(true)
    expect(mocks.filterPredicate!({ userId: 'someone-else' })).toBe(false)
    expect(mocks.deleteSeedRows).toHaveBeenCalledTimes(1)
    expect(mocks.bulkAdd).toHaveBeenCalledWith(result)
  })
})
