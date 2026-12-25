import { describe, expect, it } from 'vitest'
import { toBase, MissingRateError } from '@/utils/fx'
const rates = [
  {
    currency: 'EUR',
    date: '2026-01-15',
    rate_micro: 500000000,
    updated_at: '2026-01-15T00:00:00.000Z'
  }
]
describe('toBase', () => {
  it('returns same currency and converts a hit', () => {
    expect(toBase(1500, 'XOF', '2026-01-15', rates)).toBe(1500)
    expect(toBase(1250, 'EUR', '2026-01-15', rates)).toBe(6250)
  })
  it('throws on miss without nearby-date fallback', () => {
    expect(() => toBase(100, 'EUR', '2026-01-16', rates)).toThrow(MissingRateError)
    expect(() => toBase(100, 'USD', '2026-01-15', rates)).toThrow(MissingRateError)
  })
  it('rounds half away from zero both ways', () => {
    const half = [{ currency: 'EUR', date: '2026-01-15', rate_micro: 1000000, updated_at: 'x' }]
    // 5 minor EUR * 1000000 / (100 * 1000000) = 0.05 -> rounds to 0; use rate 50000000 => 0.5 -> 1
    const r = [{ ...half[0], rate_micro: 50000000 }]
    expect(toBase(1, 'EUR', '2026-01-15', r)).toBe(1)
    expect(toBase(-1, 'EUR', '2026-01-15', r)).toBe(-1)
  })
})
