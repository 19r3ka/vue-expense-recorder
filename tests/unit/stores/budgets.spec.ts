import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useBudgetsStore } from '@/stores/budgets'
import { db } from '@/db/dexie'
import { Category } from '@/data/categories'

// Mock DB
vi.mock('@/db/dexie', () => ({
  db: {
    budgets: {
      toArray: vi.fn(),
      put: vi.fn()
    }
  }
}))

describe('Budgets Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('fetches budgets', async () => {
    const store = useBudgetsStore()
    const mockBudgets = [{ id: 'b1', limit: 1000, period: 'MONTHLY' }]
    vi.mocked(db.budgets.toArray).mockResolvedValueOnce(mockBudgets as unknown as Budget[])

    await store.fetchBudgets()
    expect(store.budgets).toEqual(mockBudgets)
  })

  it('saves budget', async () => {
    const store = useBudgetsStore()
    const newBudget = {
      id: crypto.randomUUID(),
      userId: 'u1',
      categoryId: Category.Food,
      limit: 500,
      period: 'MONTHLY' as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    vi.mocked(db.budgets.put).mockResolvedValueOnce(newBudget.id)

    await store.saveBudget(newBudget)
    expect(db.budgets.put).toHaveBeenCalledWith(expect.objectContaining({ limit: 500 }))
    expect(store.budgets).toHaveLength(1)
  })

  it('validates budget before saving', async () => {
    const store = useBudgetsStore()
    const invalidBudget = {
      id: 'b1',
      limit: -100 // Invalid
    } as unknown as Budget

    await expect(store.saveBudget(invalidBudget)).rejects.toThrow()
  })
})
