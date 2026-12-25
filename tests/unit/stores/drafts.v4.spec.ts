import { describe, expect, it } from 'vitest'
import { draftToExpenseV4 } from '@/stores/drafts'

describe('draftToExpenseV4', () => {
  it('converts 12.50 EUR draft to 1250 minor and does not duplicate items', () => {
    const record = draftToExpenseV4(
      {
        id: '11111111-1111-4111-8111-111111111111',
        receiptImageId: '22222222-2222-4222-8222-222222222222',
        status: 'ready',
        createdAt: '2026-01-15T12:00:00.000Z',
        ocrData: {
          amount: 12.5,
          currency: 'EUR',
          date: '2026-01-15',
          merchant: 'Shop',
          confidence: 90,
          lineItems: [{ description: 'Milk', quantity: 1, unitPrice: 12.5, totalPrice: 12.5 }]
        }
      },
      '33333333-3333-4333-8333-333333333333',
      '2026-01-15T12:00:00.000Z'
    )
    expect(record.amount_original).toBe(1250)
    expect(record.currency).toBe('EUR')
    expect(record.items).toHaveLength(1)
    expect(record.category_source).toBe('ocr')
  })
})
