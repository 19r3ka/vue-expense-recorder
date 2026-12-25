import { db } from '@/db/dexie'
import { ExpenseV4Schema, PlaceV4Schema, RateV4Schema } from '@/schemas/expense.v4.schema'
import type { ExpenseV4, PlaceV4, RateV4 } from '@/schemas/expense.v4.schema'

export interface ExportBundle {
  schema_version: 4
  exported_at: string
  expenses: ExpenseV4[]
  places: PlaceV4[]
  rates: RateV4[]
}

export async function exportAll(now: Date | string = new Date()): Promise<string> {
  const exportedAt = typeof now === 'string' ? now : now.toISOString()
  const expenses = (await db.expenses.toArray()).map((e) => ExpenseV4Schema.parse(e))
  const places = (await db.places.toArray()).map((p) => PlaceV4Schema.parse(p))
  const rates = (await db.rates.toArray()).map((r) => RateV4Schema.parse(r))
  expenses.sort((a, b) => a.id.localeCompare(b.id))
  places.sort((a, b) => a.id.localeCompare(b.id))
  rates.sort((a, b) => `${a.currency}${a.date}`.localeCompare(`${b.currency}${b.date}`))
  const bundle: ExportBundle = {
    schema_version: 4,
    exported_at: exportedAt,
    expenses,
    places,
    rates
  }
  return JSON.stringify(bundle)
}
