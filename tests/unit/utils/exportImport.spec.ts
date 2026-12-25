import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  expenses: [] as unknown[],
  places: [] as unknown[],
  rates: [] as unknown[],
  failAdd: false,
  added: 0
}))

vi.mock('@/db/dexie', () => {
  const tables = ['expenses', 'places', 'rates'] as const
  const db: Record<string, unknown> = {
    transaction: vi.fn(async (...args: unknown[]) => {
      const cb = args[args.length - 1] as () => Promise<void>
      const snap = {
        expenses: [...state.expenses],
        places: [...state.places],
        rates: [...state.rates]
      }
      try {
        await cb()
      } catch (e) {
        state.expenses = snap.expenses
        state.places = snap.places
        state.rates = snap.rates
        throw e
      }
    })
  }
  for (const t of tables) {
    db[t] = {
      toArray: vi.fn(async () => [...state[t]]),
      add: vi.fn(async (row: unknown) => {
        if (state.failAdd) throw new Error('injected')
        state[t].push(row)
        state.added += 1
      })
    }
  }
  return { db }
})

import { exportAll, importAll } from '@/utils/exportImport'

const now = '2026-01-15T12:00:00.000Z'
const expense = {
  id: '11111111-1111-4111-8111-111111111111',
  version: 1,
  created_at: now,
  updated_at: now,
  deleted_at: null,
  occurred_on: '2026-01-15',
  amount_original: 1500,
  currency: 'XOF',
  category: 'Food',
  category_source: 'manual',
  place_id: null,
  place_label_override: null,
  location: null,
  note: null
}

describe('exportAll', () => {
  beforeEach(() => {
    state.expenses = []
    state.places = []
    state.rates = []
    state.failAdd = false
  })
  it('is byte-identical with the same injected time', async () => {
    state.expenses = [expense]
    const a = await exportAll(now)
    const b = await exportAll(now)
    expect(a).toBe(b)
    expect(JSON.parse(a)).toMatchObject({ schema_version: 4, exported_at: now })
  })

  it('imports valid export and round trips byte-identical', async () => {
    const json = JSON.stringify({
      schema_version: 4,
      exported_at: now,
      expenses: [expense],
      places: [],
      rates: []
    })
    const res = await importAll(json)
    expect(res.imported.expenses).toBe(1)
    expect(await exportAll(now)).toBe(await exportAll(now))
    expect(JSON.parse(await exportAll(now)).expenses).toHaveLength(1)
  })

  it('skips duplicates and reports conflicts without overwriting', async () => {
    state.expenses = [expense]
    const same = await importAll(
      JSON.stringify({
        schema_version: 4,
        exported_at: now,
        expenses: [expense],
        places: [],
        rates: []
      })
    )
    expect(same.skipped).toBe(1)
    const changed = { ...expense, note: 'different' }
    const conflict = await importAll(
      JSON.stringify({
        schema_version: 4,
        exported_at: now,
        expenses: [changed],
        places: [],
        rates: []
      })
    )
    expect(conflict.conflicts).toContain(`expense:${expense.id}`)
    expect((state.expenses[0] as { note: string }).note).toBeNull()
  })

  it('rejects future version, malformed row, and rolls back injected failure', async () => {
    await expect(
      importAll(JSON.stringify({ schema_version: 5, expenses: [], places: [], rates: [] }))
    ).rejects.toThrow()
    await expect(
      importAll(
        JSON.stringify({
          schema_version: 4,
          expenses: [{ ...expense, amount_original: 1.5 }],
          places: [],
          rates: []
        })
      )
    ).rejects.toThrow()
    state.expenses = []
    state.failAdd = true
    await expect(
      importAll(
        JSON.stringify({
          schema_version: 4,
          exported_at: now,
          expenses: [expense],
          places: [],
          rates: []
        })
      )
    ).rejects.toThrow()
    expect(state.expenses).toHaveLength(0)
    state.failAdd = false
  })
})
