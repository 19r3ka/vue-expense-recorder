import { setActivePinia, createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('@/db/dexie', () => ({
  db: { budgets: { toArray: vi.fn().mockResolvedValue([]), put: vi.fn() } }
}))
import { useBudgetsStore } from '@/stores/budgets'
import { MissingRateError } from '@/utils/fx'
const mk = (
  amount_original: number,
  currency: string,
  category = 'Food',
  deleted_at: string | null = null
) =>
  ({
    id: crypto.randomUUID(),
    version: 1,
    created_at: 'x',
    updated_at: 'x',
    deleted_at,
    occurred_on: '2026-01-15',
    amount_original,
    currency,
    category,
    category_source: 'manual',
    place_id: null,
    place_label_override: null,
    location: null,
    note: null
  }) as never
const rates = [{ currency: 'EUR', date: '2026-01-15', rate_micro: 500000000, updated_at: 'x' }]
describe('budgets computeStatuses', () => {
  beforeEach(() => setActivePinia(createPinia()))
  it('covers under, warn, over, deleted exclusion, foreign conversion', () => {
    const store = useBudgetsStore()
    store.budgets.push({
      id: 'b1',
      userId: 'u',
      categoryId: null,
      limit: 1000,
      period: 'MONTHLY',
      createdAt: 'x',
      updatedAt: 'x'
    } as never)
    expect(store.computeStatuses([mk(500, 'XOF')], rates, '2026-01')[0].status).toBe('ok')
    expect(store.computeStatuses([mk(800, 'XOF')], rates, '2026-01')[0].status).toBe('warn')
    expect(store.computeStatuses([mk(1200, 'XOF')], rates, '2026-01')[0].status).toBe('over')
    expect(
      store.computeStatuses([mk(900, 'XOF', 'Food', '2026-01-20')], rates, '2026-01')[0].spent
    ).toBe(0)
    expect(store.computeStatuses([mk(2000, 'EUR')], rates, '2026-01')[0].spent).toBe(10000)
    expect(() => store.computeStatuses([mk(100, 'GBP')], rates, '2026-01')).toThrow(
      MissingRateError
    )
  })
})
