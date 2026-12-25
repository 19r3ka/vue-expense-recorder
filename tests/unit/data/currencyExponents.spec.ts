import { describe, expect, it } from 'vitest'
import currencyData from '@/data/currencies.json'
import { exponentOf, CURRENCY_EXPONENTS } from '@/data/currencyExponents'

describe('currencyExponents', () => {
  it('defines an exponent for every currency code', () => {
    for (const code of Object.keys(currencyData)) {
      expect(Number.isInteger(CURRENCY_EXPONENTS[code])).toBe(true)
      expect(exponentOf(code)).toBeGreaterThanOrEqual(0)
    }
    expect(exponentOf('XOF')).toBe(0)
    expect(exponentOf('EUR')).toBe(2)
    expect(exponentOf('USD')).toBe(2)
  })

  it('rejects unknown currency codes', () => {
    expect(() => exponentOf('ZZZ')).toThrow()
  })
})
