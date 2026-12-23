import { toCamelCase } from '@/utils/stringUtils'

export function getCategoryLabel(category: string, t: (key: string) => string): string {
  const key = `categories.${toCamelCase(category)}`
  const label = t(key)
  return label && label !== key ? label : category
}
