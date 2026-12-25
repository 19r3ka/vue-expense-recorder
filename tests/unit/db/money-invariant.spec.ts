import { describe, expect, it } from 'vitest'
import { generateSeedExpenses } from '@/db/seed'
import { migrateExpenseV3 } from '@/db/migrations/v3ToV4'
import { draftToExpenseV4 } from '@/stores/drafts'
import fixtures from '../../fixtures/legacy-expenses.json'

describe('money invariant', () => {
  it('all v4 writers persist integer minor units', () => {
    for (const e of generateSeedExpenses({
      count: 12,
      now: new Date('2026-12-23T12:00:00.000Z')
    })) {
      expect(Number.isInteger((e as unknown as { amount_original: number }).amount_original)).toBe(
        true
      )
    }
    for (const v of Object.values(fixtures)) {
      expect(Number.isInteger(migrateExpenseV3(v).amount_original)).toBe(true)
    }
    const draft = draftToExpenseV4(
      {
        id: '11111111-1111-4111-8111-111111111111',
        receiptImageId: '22222222-2222-4222-8222-222222222222',
        status: 'ready',
        createdAt: '2026-01-15T12:00:00.000Z',
        ocrData: { amount: 12.5, currency: 'EUR', confidence: 90 }
      },
      '33333333-3333-4333-8333-333333333333',
      '2026-01-15T12:00:00.000Z'
    )
    expect(Number.isInteger(draft.amount_original)).toBe(true)
  })
})
