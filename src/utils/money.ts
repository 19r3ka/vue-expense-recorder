import { exponentOf } from '@/data/currencyExponents'

export function toMinor(amount: number, currency: string): number {
  if (!Number.isFinite(amount)) throw new Error('Amount must be finite')
  const exp = exponentOf(currency)
  return Math.round(amount * 10 ** exp)
}

export function fromMinor(minor: number, currency: string): number {
  if (!Number.isInteger(minor)) throw new Error('Minor units must be an integer')
  const exp = exponentOf(currency)
  return minor / 10 ** exp
}
