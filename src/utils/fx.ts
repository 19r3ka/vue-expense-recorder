import { exponentOf } from '@/data/currencyExponents'
import type { RateV4 } from '@/schemas/expense.v4.schema'

export class MissingRateError extends Error {}

function roundHalfAway(n: bigint, d: bigint): bigint {
  const neg = n < 0n
  const abs = neg ? -n : n
  let q = abs / d
  const r = abs % d
  if (r * 2n >= d) q += 1n
  return neg ? -q : q
}

export function toBase(
  amountMinor: number,
  currency: string,
  date: string,
  rates: RateV4[]
): number {
  if (currency === 'XOF') return amountMinor
  const rate = rates.find((r) => r.currency === currency && r.date === date)
  if (!rate) throw new MissingRateError(`Missing rate for ${currency} on ${date}`)
  const exp = exponentOf(currency)
  const num = BigInt(amountMinor) * BigInt(rate.rate_micro)
  const den = 10n ** BigInt(exp) * 1000000n
  return Number(roundHalfAway(num, den))
}
