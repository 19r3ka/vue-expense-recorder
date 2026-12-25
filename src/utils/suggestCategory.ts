import { CATEGORIES, type Category } from '@/data/categories'
const VALID = new Set<string>(CATEGORIES)
export interface CategoryHistoryRow {
  key: string
  category: string
}
export function suggestCategory(key: string, history: CategoryHistoryRow[]): Category | null {
  if (!key) return null
  const norm = key.trim().toLowerCase()
  const counts = new Map<Category, number>()
  for (const row of history) {
    if (row.key.trim().toLowerCase() !== norm) continue
    if (!VALID.has(row.category)) continue
    const cat = row.category as Category
    counts.set(cat, (counts.get(cat) ?? 0) + 1)
  }
  if (counts.size === 0) return null
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1])
  if (sorted.length > 1 && sorted[0][1] === sorted[1][1]) return null
  return sorted[0][0]
}

export type CategorySource = 'manual' | 'rule' | 'ocr' | 'legacy'
export type CategoryAction = 'manual' | 'accept_suggestion' | 'accept_ocr' | 'reject_suggestion'
export function nextCategorySource(
  current: CategorySource,
  action: CategoryAction
): CategorySource {
  if (action === 'accept_suggestion') return 'rule'
  if (action === 'accept_ocr') return 'ocr'
  if (action === 'manual') return 'manual'
  return current
}
