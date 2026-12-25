import { setActivePinia, createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
const state = vi.hoisted(() => ({ rows: [] as Array<Record<string, unknown>> }))
vi.mock('@/db/dexie', () => ({
  db: {
    rates: {
      toArray: vi.fn(async () => [...state.rows]),
      add: vi.fn(async (r: Record<string, unknown>) => {
        state.rows.push(r)
      }),
      put: vi.fn(async (r: Record<string, unknown>) => {
        const i = state.rows.findIndex((x) => x.currency === r.currency && x.date === r.date)
        state.rows[i] = r
      })
    }
  }
}))
import { useRatesStore } from '@/stores/rates'
describe('rates store', () => {
  beforeEach(() => {
    state.rows = []
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })
  it('upserts, edits, exact lookup, and reports missing', async () => {
    const store = useRatesStore()
    await store.upsertRate({ currency: 'EUR', date: '2026-01-15', rate_micro: 655957000 })
    await store.upsertRate({ currency: 'EUR', date: '2026-01-15', rate_micro: 700000000 })
    expect((await store.getRate('EUR', '2026-01-15'))?.rate_micro).toBe(700000000)
    expect((await store.lookupRate('EUR', '2026-01-16')).status).toBe('missing')
    expect((await store.lookupRate('EUR', '2026-01-15')).status).toBe('ok')
  })
})
