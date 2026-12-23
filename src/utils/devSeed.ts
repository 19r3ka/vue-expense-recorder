import { DEFAULT_SEED_COUNT, MAX_SEED_COUNT, seedExpenses } from '@/db/seed'
import pinia from '@/plugins/pinia'
import { useExpensesStore } from '@/stores/expenses'

export function parseSeedParam(raw: string | null): number {
  if (raw === null || raw.trim() === '') return DEFAULT_SEED_COUNT
  const parsed = Number.parseInt(raw, 10)
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_SEED_COUNT
  return Math.min(parsed, MAX_SEED_COUNT)
}

export function parseRandomCurrenciesParam(raw: string | null): boolean {
  return (
    String(raw ?? '')
      .trim()
      .toLowerCase() === 'random'
  )
}

export async function maybeSeedFromDevUrl(): Promise<number | null> {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null

  const url = new URL(window.location.href)
  const hasSeed = url.searchParams.has('seed')
  const randomCurrencies = parseRandomCurrenciesParam(url.searchParams.get('currency'))
  if (!hasSeed && !randomCurrencies) return null

  const count = parseSeedParam(url.searchParams.get('seed'))
  url.searchParams.delete('seed')
  if (url.searchParams.has('currency')) url.searchParams.delete('currency')
  window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`)

  try {
    const seeded = await seedExpenses({ count, randomCurrencies })
    const store = useExpensesStore(pinia)
    await store.fetchExpenses()
    console.log(`[dev-seed] seeded ${seeded.length} expenses`)
    return seeded.length
  } catch (error) {
    console.error('[dev-seed] failed', error)
    return null
  }
}
