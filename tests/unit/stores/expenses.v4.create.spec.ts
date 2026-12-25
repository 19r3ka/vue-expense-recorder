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
})
