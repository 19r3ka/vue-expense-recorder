import { db } from '@/db/dexie'
import { ExpenseV4Schema, PlaceV4Schema, RateV4Schema } from '@/schemas/expense.v4.schema'
import type { ExpenseV4, PlaceV4, RateV4 } from '@/schemas/expense.v4.schema'
import { markExportSuccess } from '@/utils/pendingCounter'
import { createExpenseEvent, createPlaceEvent, writeRateEvent } from '@/db/events'

export interface ExportBundle {
  schema_version: 4
  exported_at: string
  expenses: ExpenseV4[]
  places: PlaceV4[]
  rates: RateV4[]
}

export async function exportAll(now: Date | string = new Date()): Promise<string> {
  const exportedAt = typeof now === 'string' ? now : now.toISOString()
  const expenses = (await db.expenses.toArray()).map((e) =>
    ExpenseV4Schema.parse(e as unknown as ExpenseV4)
  )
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
  const json = JSON.stringify(bundle)
  markExportSuccess()
  return json
}

export interface ImportResult {
  imported: { expenses: number; places: number; rates: number }
  skipped: number
  conflicts: string[]
}

export async function importAll(input: string | ExportBundle): Promise<ImportResult> {
  let raw: unknown
  try {
    raw = typeof input === 'string' ? JSON.parse(input) : input
  } catch {
    throw new Error('Invalid export JSON')
  }
  const bundle = (raw ?? {}) as Record<string, unknown>
  const version = bundle.schema_version
  if (typeof version !== 'number' || version !== 4) {
    throw new Error(`Unsupported schema_version: ${String(version)}`)
  }
  const expParsed = ExpenseV4Schema.array().safeParse(bundle.expenses ?? [])
  const placeParsed = PlaceV4Schema.array().safeParse(bundle.places ?? [])
  const rateParsed = RateV4Schema.array().safeParse(bundle.rates ?? [])
  if (!expParsed.success || !placeParsed.success || !rateParsed.success) {
    throw new Error('Invalid export row')
  }
  const expenses = expParsed.data
  const places = placeParsed.data
  const rates = rateParsed.data
  const result: ImportResult = {
    imported: { expenses: 0, places: 0, rates: 0 },
    skipped: 0,
    conflicts: []
  }

  await db.transaction('rw', db.expenses, db.places, db.rates, async () => {
    const existingE = new Map(
      (await db.expenses.toArray()).map((e) => [e.id, e as unknown as ExpenseV4])
    )
    for (const row of expenses) {
      const prev = existingE.get(row.id)
      if (prev) {
        if (JSON.stringify(prev) === JSON.stringify(row)) result.skipped += 1
        else result.conflicts.push(`expense:${row.id}`)
      } else {
        await createExpenseEvent(row as unknown as Record<string, unknown>)
        result.imported.expenses += 1
      }
    }
    const existingP = new Map((await db.places.toArray()).map((p) => [p.id, p as PlaceV4]))
    for (const row of places) {
      const prev = existingP.get(row.id)
      if (prev) {
        if (JSON.stringify(prev) === JSON.stringify(row)) result.skipped += 1
        else result.conflicts.push(`place:${row.id}`)
      } else {
        await createPlaceEvent(row as unknown as Record<string, unknown>)
        result.imported.places += 1
      }
    }
    const existingR = new Map(
      (await db.rates.toArray()).map((r) => [`${r.currency}:${r.date}`, r as RateV4])
    )
    for (const row of rates) {
      const key = `${row.currency}:${row.date}`
      const prev = existingR.get(key)
      if (prev) {
        if (JSON.stringify(prev) === JSON.stringify(row)) result.skipped += 1
        else result.conflicts.push(`rate:${key}`)
      } else {
        await writeRateEvent(row as unknown as Record<string, unknown>, true)
        result.imported.rates += 1
      }
    }
  })
  return result
}
