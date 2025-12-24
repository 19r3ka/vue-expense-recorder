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

function generateDescriptionFromItems(items: ExpenseItem[]): string {
  if (!items || items.length === 0) return ''

  const names = items.map((i) => i.name.trim()).filter(Boolean)
  if (names.length === 0) return ''

  if (names.length === 1) return names[0]
  if (names.length === 2) return `${names[0]}, ${names[1]}`

  const count = names.length - 2
  const plural = count === 1 ? 'other' : 'others'
  return `${names[0]}, ${names[1]}, and ${count} ${plural}`
}

export { toCamelCase, toSnakeCase, capitalize, generateDescriptionFromItems }
