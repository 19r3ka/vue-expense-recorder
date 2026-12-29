import { db } from '@/db/dexie'
import { CATEGORIES, type Category } from '@/data/categories'
import type { Expense, ExpenseItem } from '@/schemas/expense.schema'
import { toMinor } from '@/utils/money'
import { writeExpensesBulk } from '@/db/events'

export const SEED_USER_ID = 'seed-user'
export const DEFAULT_SEED_COUNT = 120
export const MAX_SEED_COUNT = 1000
export const SEED_CURRENCIES = [
  'USD',
  'EUR',
  'GBP',
  'NGN',
  'GHS',
  'ZAR',
  'KES',
  'CAD',
  'AUD',
  'CHF',
  'JPY',
  'CNY'
] as const

type SeedTemplate = {
  description: string
  category: Category
  merchant: string
  items: Array<{ name: string; min: number; max: number }>
  location?: { label: string; latitude: number; longitude: number }
}

const LOME = { label: 'Lomé, Togo', latitude: 6.1319, longitude: 1.2228 }

const TEMPLATES: SeedTemplate[] = [
  {
    description: 'Clothing purchase',
    category: 'Clothing',
    merchant: 'Fashion store',
    items: [{ name: 'T-shirt', min: 4000, max: 12000 }],
    location: LOME
  },
  {
    description: 'Cinema night',
    category: 'Entertainment',
    merchant: 'Cinema',
    items: [{ name: 'Movie ticket', min: 3000, max: 7000 }]
  },
  {
    description: 'Lunch',
    category: 'Food',
    merchant: 'Local restaurant',
    items: [{ name: 'Lunch plate', min: 1500, max: 5000 }],
    location: LOME
  },
  {
    description: 'Groceries',
    category: 'Food',
    merchant: 'Supermarket',
    items: [
      { name: 'Rice', min: 1500, max: 6000 },
      { name: 'Vegetables', min: 500, max: 3000 },
      { name: 'Bread', min: 400, max: 1200 }
    ]
  },
  {
    description: 'Birthday gift',
    category: 'GiftDonation',
    merchant: 'Gift shop',
    items: [{ name: 'Gift', min: 3000, max: 15000 }]
  },
  {
    description: 'Pharmacy',
    category: 'HealthPersonalCare',
    merchant: 'Pharmacie',
    items: [{ name: 'Medicine', min: 1000, max: 8000 }],
    location: LOME
  },
  {
    description: 'Household supplies',
    category: 'HouseholdSupply',
    merchant: 'Market',
    items: [
      { name: 'Soap', min: 500, max: 2000 },
      { name: 'Detergent', min: 1000, max: 4000 }
    ]
  },
  {
    description: 'Monthly rent',
    category: 'Housing',
    merchant: 'Landlord',
    items: [{ name: 'Rent', min: 75000, max: 120000 }],
    location: LOME
  },
  {
    description: 'Personal care',
    category: 'Personal',
    merchant: 'Salon',
    items: [{ name: 'Haircut', min: 2000, max: 5000 }]
  },
  {
    description: 'Taxi ride',
    category: 'Transportation',
    merchant: 'Taxi',
    items: [{ name: 'Taxi fare', min: 1000, max: 4000 }],
    location: LOME
  },
  {
    description: 'Electricity bill',
    category: 'Utilities',
    merchant: 'Togo Electricity',
    items: [{ name: 'Prepaid meter', min: 5000, max: 15000 }]
  },
  {
    description: 'Miscellaneous',
    category: 'Other',
    merchant: 'Corner shop',
    items: [{ name: 'Small purchase', min: 500, max: 3000 }]
  }
]

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

function createRng(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 0x100000000
  }
}

function pickCount(rng: () => number, max: number): number {
  return 1 + Math.floor(rng() * max)
}

export function generateSeedExpenses(
  options: {
    count?: number
    now?: Date
    seed?: number
    randomCurrencies?: boolean
  } = {}
): Expense[] {
  const count = Math.min(
    Math.max(1, Math.floor(options.count ?? DEFAULT_SEED_COUNT)),
    MAX_SEED_COUNT
  )
  const now = options.now ?? new Date()
  const rng = createRng(options.seed ?? 20261223)
  const nowMs = now.getTime()
  const windowMs = 90 * 24 * 60 * 60 * 1000
  const expenses: Expense[] = []
  const categories = new Set<Category>()

  for (let index = 0; index < count; index += 1) {
    const template = TEMPLATES[index % TEMPLATES.length]
    categories.add(template.category)
    const currency = options.randomCurrencies
      ? SEED_CURRENCIES[Math.floor(rng() * SEED_CURRENCIES.length)]
      : 'XOF'
    const itemCount = pickCount(rng, template.items.length)
    const items: ExpenseItem[] = []

    for (let itemIndex = 0; itemIndex < itemCount; itemIndex += 1) {
      const source = template.items[itemIndex]
      const quantity = pickCount(rng, 3)
      const unitPrice = round2(source.min + rng() * (source.max - source.min))
      items.push({
        id: crypto.randomUUID(),
        description: source.name,
        category: template.category,
        quantity,
        unitPrice,
        total: round2(unitPrice * quantity)
      })
    }

    const amount = round2(items.reduce((sum, item) => sum + item.total, 0))
    const occurredAt = new Date(
      nowMs - Math.floor((index / count) * windowMs) - Math.floor(rng() * 24 * 60 * 60 * 1000)
    )
    const date = new Date(Math.min(occurredAt.getTime(), nowMs)).toISOString()
    const baseLocation = template.location ?? LOME
    const withLocation = rng() < 0.75
    const lat = Number((baseLocation.latitude + (rng() - 0.5) * 0.04).toFixed(5))
    const lng = Number((baseLocation.longitude + (rng() - 0.5) * 0.04).toFixed(5))
    void withLocation
    const location = { lat, lng, latitude: lat, longitude: lng, label: baseLocation.label }

    const record = {
      id: crypto.randomUUID(),
      userId: SEED_USER_ID,
      description: template.description,
      amount,
      currency,
      category: template.category,
      date,
      items,
      merchant: template.merchant,
      location,
      createdAt: date,
      updatedAt: date,
      version: 1,
      created_at: date,
      updated_at: date,
      deleted_at: null,
      occurred_on: date.slice(0, 10),
      amount_original: toMinor(amount, currency),
      category_source: 'legacy',
      place_id: null,
      place_label_override: location.label,
      note: null
    }
    expenses.push(record as unknown as Expense)
  }

  // Every category should be represented in a full seed; small custom seeds may not cover all.
  if (count >= TEMPLATES.length) {
    for (const category of CATEGORIES) {
      if (!categories.has(category)) {
        throw new Error(`Seed generator did not cover category ${category}`)
      }
    }
  }

  return expenses
}

export async function seedExpenses(
  options: {
    count?: number
    now?: Date
    seed?: number
    randomCurrencies?: boolean
  } = {}
): Promise<Expense[]> {
  const expenses = generateSeedExpenses(options)

  await db.transaction('rw', db.expenses, async () => {
    await db.expenses.filter((expense) => expense.userId === SEED_USER_ID).delete()
    await writeExpensesBulk(expenses as unknown as Array<Record<string, unknown>>)
  })

  return expenses
}
