import { describe, expect, it } from 'vitest'
import { fromMinor, toMinor } from '@/utils/money'

describe('money', () => {
  it('converts major units to minor units', () => {
    expect(toMinor(1234.5, 'EUR')).toBe(123450)
    expect(toMinor(1500, 'XOF')).toBe(1500)
  })

  it('round trips', () => {
    for (const [amount, currency] of [
      [12.34, 'USD'],
      [1500, 'XOF'],
      [99.99, 'EUR']
    ] as const) {
      expect(fromMinor(toMinor(amount, currency), currency)).toBeCloseTo(amount, 6)
    }
  })

  it('rejects invalid input', () => {
    expect(() => toMinor(Number.NaN, 'EUR')).toThrow()
    expect(() => toMinor(Infinity, 'EUR')).toThrow()
    expect(() => toMinor(1, 'ZZZ')).toThrow()
    expect(() => fromMinor(1.5, 'EUR')).toThrow()
    expect(() => fromMinor(100, 'ZZZ')).toThrow()
  })
})
