import { describe, it, expect, vi, beforeEach } from 'vitest'
import { maybeSeedFromDevUrl, parseSeedParam } from '@/utils/devSeed'

const mocks = vi.hoisted(() => ({
  seedExpenses: vi.fn(),
  fetchExpenses: vi.fn()
}))

vi.mock('@/db/seed', () => ({
  DEFAULT_SEED_COUNT: 120,
  MAX_SEED_COUNT: 1000,
  seedExpenses: mocks.seedExpenses
}))

vi.mock('@/stores/expenses', () => ({
  useExpensesStore: () => ({ fetchExpenses: mocks.fetchExpenses })
}))

describe('dev seed URL trigger', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.seedExpenses.mockImplementation(async ({ count }: { count: number }) =>
      Array.from({ length: count }, (_, i) => ({ id: `seed-${i}` }))
    )
    mocks.fetchExpenses.mockResolvedValue({ success: true })
    window.history.replaceState({}, '', '/vue-expense-recorder/')
  })

  it('parses counts with defaults and a cap', () => {
    expect(parseSeedParam(null)).toBe(120)
    expect(parseSeedParam('')).toBe(120)
    expect(parseSeedParam('abc')).toBe(120)
    expect(parseSeedParam('0')).toBe(120)
    expect(parseSeedParam('150')).toBe(150)
    expect(parseSeedParam('9999')).toBe(1000)
  })

  it('seeds from ?seed=150, refreshes store, and strips the query param', async () => {
    window.history.replaceState({}, '', '/vue-expense-recorder/?seed=150&foo=bar')

    const result = await maybeSeedFromDevUrl()

    expect(result).toBe(150)
    expect(mocks.seedExpenses).toHaveBeenCalledWith({ count: 150 })
    expect(mocks.fetchExpenses).toHaveBeenCalledTimes(1)
    expect(window.location.search).toBe('?foo=bar')
  })

  it('uses the default count when ?seed has no value', async () => {
    window.history.replaceState({}, '', '/vue-expense-recorder/?seed')

    const result = await maybeSeedFromDevUrl()

    expect(result).toBe(120)
    expect(mocks.seedExpenses).toHaveBeenCalledWith({ count: 120 })
    expect(window.location.search).toBe('')
  })

  it('does nothing when no seed param is present', async () => {
    const result = await maybeSeedFromDevUrl()

    expect(result).toBeNull()
    expect(mocks.seedExpenses).not.toHaveBeenCalled()
    expect(mocks.fetchExpenses).not.toHaveBeenCalled()
  })
})
