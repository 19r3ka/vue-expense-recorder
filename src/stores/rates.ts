import { defineStore } from 'pinia'
import { db } from '@/db/dexie'
import type { RateV4 } from '@/schemas/expense.v4.schema'
import { writeRateEvent } from '@/db/events'

export type RateLookup = { status: 'ok'; rate: RateV4 } | { status: 'missing' }

export const useRatesStore = defineStore('rates', () => {
  async function upsertRate(input: {
    currency: string
    date: string
    rate_micro: number
  }): Promise<RateV4> {
    const rows = (await db.rates.toArray()) as unknown as RateV4[]
    const existing = rows.find((r) => r.currency === input.currency && r.date === input.date)
    const row: RateV4 = { ...input, updated_at: new Date().toISOString() }
    await writeRateEvent(row as unknown as Record<string, unknown>, !existing)
    return row
  }
  async function getRate(currency: string, date: string): Promise<RateV4 | null> {
    const rows = (await db.rates.toArray()) as unknown as RateV4[]
    return rows.find((r) => r.currency === currency && r.date === date) ?? null
  }
  async function lookupRate(currency: string, date: string): Promise<RateLookup> {
    if (currency === 'XOF') return { status: 'missing' }
    const rate = await getRate(currency, date)
    return rate ? { status: 'ok', rate } : { status: 'missing' }
  }
  return { upsertRate, getRate, lookupRate }
})
