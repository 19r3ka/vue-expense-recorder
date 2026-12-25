import { describe, expect, it } from 'vitest'
import { generateSeedExpenses } from '@/db/seed'
import { ExpenseV4Schema } from '@/schemas/expense.v4.schema'

describe('seed v4 records', () => {
  it('every seeded record passes the v4 schema', () => {
    const expenses = generateSeedExpenses({ count: 12, now: new Date('2026-12-23T12:00:00.000Z') })
    for (const e of expenses) {
      expect(ExpenseV4Schema.safeParse(e).success).toBe(true)
    }
  })
})
