import { Category } from '@/data/categories'
import type { ExpenseItem } from '@/schemas/expense.schema'
import { suggestCategory, type CategoryHistoryRow } from '@/utils/suggestCategory'

// Simple keyword map
const RULES: Record<string, Category> = {
  uber: Category.Transportation,
  lyft: Category.Transportation,
  taxi: Category.Transportation,
  bus: Category.Transportation,
  train: Category.Transportation,
  subway: Category.Transportation,
  shell: Category.Transportation,
  bp: Category.Transportation,
  chevron: Category.Transportation,
  gas: Category.Transportation,

  netflix: Category.Entertainment,
  spotify: Category.Entertainment,
  hulu: Category.Entertainment,
  cinema: Category.Entertainment,
  movie: Category.Entertainment,
  game: Category.Entertainment,
  nintendo: Category.Entertainment,
  steam: Category.Entertainment,

  kroger: Category.Food,
  walmart: Category.Food, // Could be household, but food is safer default
  'whole foods': Category.Food,
  'trader joe': Category.Food,
  safeway: Category.Food,
  aldi: Category.Food,
  publix: Category.Food,
  restaurant: Category.Food,
  cafe: Category.Food,
  coffee: Category.Food,
  starbucks: Category.Food,
  mcdonald: Category.Food,
  burger: Category.Food,
  pizza: Category.Food,

  amazon: Category.HouseholdSupply, // Very generic, but usually supplies
  target: Category.HouseholdSupply,

  rent: Category.Housing,
  mortgage: Category.Housing,

  doctor: Category.HealthPersonalCare,
  pharmacy: Category.HealthPersonalCare,
  cvs: Category.HealthPersonalCare,
  walgreens: Category.HealthPersonalCare,

  electric: Category.Utilities,
  water: Category.Utilities,
  internet: Category.Utilities,
  comcast: Category.Utilities,
  att: Category.Utilities,
  verizon: Category.Utilities,

  gift: Category.GiftDonation,
  donation: Category.GiftDonation,
  charity: Category.GiftDonation,

  shirt: Category.Clothing,
  pants: Category.Clothing,
  dress: Category.Clothing,
  shoes: Category.Clothing,
  nike: Category.Clothing,
  adidas: Category.Clothing,
  uniqlo: Category.Clothing,
  zara: Category.Clothing
}

export function useAutoCategorization() {
  function predictCategory(description: string): Category | null {
    if (!description) return null
    const lower = description.toLowerCase()

    // Find first matching keyword
    const match = Object.keys(RULES).find((keyword) => lower.includes(keyword))
    return match ? RULES[match] : null
  }

  function deriveMainCategory(items: ExpenseItem[]): Category {
    if (!items || items.length === 0) return Category.Other

    // Sum amounts per category
    const sums: Record<string, number> = {}
    items.forEach((item) => {
      sums[item.category] = (sums[item.category] || 0) + item.total
    })

    // Find category with max sum
    let maxCat: Category = Category.Other
    let maxVal = -1

    Object.entries(sums).forEach(([cat, val]) => {
      if (val > maxVal) {
        maxVal = val
        maxCat = cat as Category
      }
    })

    return maxCat
  }

  function suggestFromHistory(key: string, history: CategoryHistoryRow[]): Category | null {
    return suggestCategory(key, history)
  }

  return {
    predictCategory,
    deriveMainCategory,
    suggestFromHistory
  }
}
