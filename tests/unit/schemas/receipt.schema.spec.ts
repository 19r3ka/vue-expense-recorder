import { describe, expect, it } from 'vitest'
import { OCRResultSchema } from '@/schemas/receipt.schema'

const base = { confidence: 80 }

describe('receipt schema items', () => {
  it('keeps items when provided', () => {
    const parsed = OCRResultSchema.parse({
      ...base,
      items: [{ description: 'Milk', totalPrice: 2 }]
    })
    expect(parsed.items).toHaveLength(1)
  })

  it('does not create items when absent', () => {
    const parsed = OCRResultSchema.parse(base)
    expect(parsed.items).toBeUndefined()
  })

  it('rejects an invalid item', () => {
    expect(
      OCRResultSchema.safeParse({ ...base, items: [{ description: '', totalPrice: 2 }] }).success
    ).toBe(false)
  })
})
