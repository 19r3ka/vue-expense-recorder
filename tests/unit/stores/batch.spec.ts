import { setActivePinia, createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
const mocks = vi.hoisted(() => ({ added: [] as unknown[], failAt: 0, transactionCalls: 0 }))
vi.mock('@/db/dexie', () => ({
  db: {
    expenses: {
      add: vi.fn(async (r: unknown) => {
        if (mocks.failAt && mocks.added.length + 1 >= mocks.failAt) throw new Error('fail')
        mocks.added.push(r)
      })
    },
    transaction: vi.fn(async (...args: unknown[]) => {
      const cb = args[args.length - 1] as () => Promise<void>
      const snap = [...mocks.added]
      try {
        await cb()
      } catch (e) {
        mocks.added = snap
        throw e
      }
    })
  }
}))
import {
  loadBatchRows,
  normalizeLocalDate,
  prefillBatchRowFromOcr,
  saveBatch,
  saveBatchRows,
  useDraftsStore
} from '@/stores/drafts'

describe('batch helpers', () => {
  beforeEach(() => {
    saveBatchRows([])
    mocks.added = []
    mocks.failAt = 0
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })
  it('persists rows across store reload and keeps OCR prefill with existing rows', () => {
    const store = useDraftsStore()
    store.addBatchRow({
      amount_original: 100,
      currency: 'XOF',
      category: 'Food',
      occurred_on: '2026-01-15',
      note: null,
      place_id: null,
      place_label_override: null,
      location: null
    })
    store.addOcrBatchRow({ amount: 12.5, currency: 'EUR', confidence: 90 })
    expect(loadBatchRows()).toHaveLength(2)
    setActivePinia(createPinia())
    const reloaded = useDraftsStore()
    expect(reloaded.batchRows).toHaveLength(2)
    expect(reloaded.batchRows[1].amount_original).toBe(1250)
  })
  it('normalizes local dates at day boundaries', () => {
    expect(normalizeLocalDate(new Date(2026, 0, 1, 0, 0))).toBe('2026-01-01')
    expect(normalizeLocalDate(new Date(2026, 0, 1, 23, 59))).toBe('2026-01-01')
  })
  it('saves five rows in one transaction and rolls back on injected failure', async () => {
    const rows = Array.from({ length: 5 }, () =>
      prefillBatchRowFromOcr({ amount: 10, currency: 'XOF', confidence: 90 }, '2026-01-15')
    )
    await saveBatch(rows, '2026-01-15', '2026-01-15T12:00:00.000Z')
    expect(mocks.added).toHaveLength(5)
    mocks.added = []
    mocks.failAt = 2
    await expect(saveBatch(rows, '2026-01-15', '2026-01-15T12:00:00.000Z')).rejects.toThrow()
    expect(mocks.added).toHaveLength(0)
  })
  it('stores GPS only for eligible rows', async () => {
    const base = prefillBatchRowFromOcr(
      { amount: 10, currency: 'XOF', confidence: 90 },
      '2026-01-15'
    )
    const now = '2026-01-15T12:10:00.000Z'
    const records = await saveBatch(
      [
        { ...base, location: { lat: 6.1, lng: 1.2 }, occurred_at: '2026-01-15T12:09:00.000Z' },
        { ...base, location: { lat: 6.2, lng: 1.3 }, occurred_at: '2026-01-15T12:00:00.000Z' }
      ],
      '2026-01-15',
      now
    )
    expect(records[0].location).toEqual({ lat: 6.1, lng: 1.2 })
    expect(records[1].location).toBeNull()
  })

  it('keeps three Add & Next rows in one session', () => {
    const store = useDraftsStore()
    for (let i = 0; i < 3; i++)
      store.addBatchRow({
        ...prefillBatchRowFromOcr({ amount: 10 + i, currency: 'XOF', confidence: 90 }, '2026-01-15')
      })
    expect(store.batchRows).toHaveLength(3)
    expect(loadBatchRows()).toHaveLength(3)
  })
})
