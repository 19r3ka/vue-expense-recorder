import { CATEGORIES, DEFAULT_CATEGORY, type Category } from '@/data/categories'
import { ExpenseV4Schema, type ExpenseV4 } from '@/schemas/expense.v4.schema'
import { toMinor } from '@/utils/money'

const VALID_CATEGORIES = new Set<string>(CATEGORIES)

export function migrateExpenseV3(input: unknown): ExpenseV4 {
  const r = (input ?? {}) as Record<string, unknown>
  const currency =
    typeof r.currency === 'string' && r.currency.trim().length > 0
      ? r.currency.trim().toUpperCase()
      : 'XOF'
  const amount = typeof r.amount === 'number' && Number.isFinite(r.amount) ? r.amount : 0
  const rawDate = typeof r.date === 'string' ? r.date : '1970-01-01T00:00:00.000Z'
  const occurred_on = /^\d{4}-\d{2}-\d{2}/.test(rawDate) ? rawDate.slice(0, 10) : '1970-01-01'
  const category: Category =
    typeof r.category === 'string' && VALID_CATEGORIES.has(r.category)
      ? (r.category as Category)
      : DEFAULT_CATEGORY
  const loc =
    r.location && typeof r.location === 'object' ? (r.location as Record<string, unknown>) : null
  const hasCoords = !!loc && typeof loc.latitude === 'number' && typeof loc.longitude === 'number'
  const label = loc && typeof loc.label === 'string' && loc.label.length > 0 ? loc.label : null
  const location = hasCoords
    ? { lat: loc!.latitude as number, lng: loc!.longitude as number }
    : null
  const place_label_override = loc && !hasCoords ? label : null

  let items: ExpenseV4['items']
  if (Array.isArray(r.items) && r.items.length > 0) {
    items = r.items.map((raw) => {
      const item = (raw ?? {}) as Record<string, unknown>
      const itemCategory =
        typeof item.category === 'string' && VALID_CATEGORIES.has(item.category)
          ? (item.category as Category)
          : DEFAULT_CATEGORY
      return {
        id: typeof item.id === 'string' ? item.id : crypto.randomUUID(),
        description:
          typeof item.description === 'string' && item.description.length > 0
            ? item.description
            : 'Legacy item',
        category: itemCategory,
        quantity: typeof item.quantity === 'number' ? item.quantity : 1,
        unitPrice:
          typeof item.unitPrice === 'number'
            ? item.unitPrice
            : typeof item.total === 'number'
              ? item.total
              : 0,
        total: typeof item.total === 'number' ? item.total : 0
      }
    })
  }

  const createdAt = typeof r.createdAt === 'string' ? r.createdAt : '1970-01-01T00:00:00.000Z'
  const updatedAt = typeof r.updatedAt === 'string' ? r.updatedAt : createdAt
  const result: ExpenseV4 = {
    id: typeof r.id === 'string' ? r.id : crypto.randomUUID(),
    version: 1,
    created_at: createdAt,
    updated_at: updatedAt,
    deleted_at: null,
    occurred_on,
    amount_original: toMinor(amount, currency),
    currency,
    category,
    category_source: 'legacy',
    place_id: null,
    place_label_override,
    location,
    note: typeof r.note === 'string' ? r.note : null,
    ...(items ? { items } : {})
  }
  return ExpenseV4Schema.parse(result)
}
