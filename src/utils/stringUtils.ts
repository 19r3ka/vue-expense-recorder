import type { ExpenseItem } from '@/schemas/expense.schema'

/* Converts a string to snake_case  */
function toSnakeCase(name: string): string {
  return name.toLowerCase().replace(/(\s+\/\s+)+|\s+/g, '_') // Replace spaces and slashes with underscores
}

/* Converts a string (from PascalCase e.g.) to camelCase  */
function toCamelCase(str: string): string {
  return str.replace(/^[A-Z]/, (match) => match.toLowerCase())
}

// Capitalizes a string
function capitalize(word: string) {
  return word.charAt(0).toUpperCase() + word.slice(1)
}

export function generateDescriptionFromItems(items: Pick<ExpenseItem, 'description'>[]): string {
  if (!items || items.length === 0) return ''

  // 1. Get unique names/descriptions
  const names = items.map((i) => (i.description || '').trim()).filter(Boolean)
  const uniqueNames = Array.from(new Set(names))

  if (uniqueNames.length === 0) return ''

  // 2. Format
  if (uniqueNames.length === 1) return uniqueNames[0]
  if (uniqueNames.length === 2) return `${uniqueNames[0]} & ${uniqueNames[1]}`

  // 3+ items: "Item1, Item2 & 1 more"
  return `${uniqueNames[0]}, ${uniqueNames[1]} & ${uniqueNames.length - 2} more`
}

export { toCamelCase, toSnakeCase, capitalize }
