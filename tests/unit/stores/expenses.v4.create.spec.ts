import { setActivePinia, createPinia } from 'pinia'
import { describe, expect, it, beforeEach, vi } from 'vitest'
import { useExpensesStore } from '@/stores/expenses'
import { db } from '@/db/dexie'

vi.mock('@/db/dexie', () => ({
  db: {
    expenses: {
      add: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
      orderBy: vi.fn().mockReturnThis(),
      reverse: vi.fn().mockReturnThis(),
      toArray: vi.fn().mockResolvedValue([])
    }
  }
}))

describe('createExpense v4', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('persists a v4 record with integer minor units and default item', async () => {
    const store = useExpensesStore()
    const result = await store.createExpense({
      id: '11111111-1111-4111-8111-111111111111',
      version: 1,
      created_at: '2026-01-15T12:00:00.000Z',
      updated_at: '2026-01-15T12:00:00.000Z',
      deleted_at: null,
      occurred_on: '2026-01-15',
      amount_original: 1250,
      currency: 'EUR',
      category: 'Food',
      category_source: 'manual',
      place_id: null,
      place_label_override: null,
      location: null,
      note: 'Lunch'
    })
    expect(result.success).toBe(true)
    expect(db.expenses.add).toHaveBeenCalledWith(
      expect.objectContaining({
        amount_original: 1250,
        version: 1,
        occurred_on: '2026-01-15',
        items: [expect.objectContaining({ description: 'Lunch', total: 12.5 })]
      })
    )
  })

  it('increments version 1 to 2 on edit and preserves fields', async () => {
    const store = useExpensesStore()
    const created = await store.createExpense({
      id: '22222222-2222-4222-8222-222222222222',
      version: 1,
      created_at: '2026-01-15T12:00:00.000Z',
      updated_at: '2026-01-15T12:00:00.000Z',
      deleted_at: null,
      occurred_on: '2026-01-15',
      amount_original: 1250,
      currency: 'EUR',
      category: 'Food',
      category_source: 'manual',
      place_id: null,
      place_label_override: null,
      location: null,
      note: 'Lunch'
    })
    expect(created.success).toBe(true)
    if (!created.success) return
    const updated = await store.updateExpense({
      ...(created.data as never),
      note: 'Dinner'
    } as never)
    expect(updated.success).toBe(true)
    if (updated.success) {
      expect((updated.data as unknown as { version: number }).version).toBe(2)
      expect(updated.data.note).toBe('Dinner')
      expect((updated.data as unknown as { amount_original: number }).amount_original).toBe(1250)
    }
  })

  it('deleteExpense writes tombstone and filters from state', async () => {
    const store = useExpensesStore()
    const created = await store.createExpense({
      id: '33333333-3333-4333-8333-333333333333',
      version: 1,
      created_at: '2026-01-15T12:00:00.000Z',
      updated_at: '2026-01-15T12:00:00.000Z',
      deleted_at: null,
      occurred_on: '2026-01-15',
      amount_original: 1000,
      currency: 'XOF',
      category: 'Food',
      category_source: 'manual',
      place_id: null,
      place_label_override: null,
      location: null,
      note: 'Lunch'
    })
    expect(created.success).toBe(true)
    const result = await store.deleteExpense('33333333-3333-4333-8333-333333333333')
    expect(result.success).toBe(true)
    expect(store.expenses).toHaveLength(0)
    expect(db.expenses.put).toHaveBeenCalledWith(
      expect.objectContaining({
        id: '33333333-3333-4333-8333-333333333333',
        deleted_at: expect.any(String)
      })
    )
  })
})
