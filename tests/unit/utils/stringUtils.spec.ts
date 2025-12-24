import { describe, it, expect } from 'vitest'
import { generateDescriptionFromItems } from '@/utils/stringUtils'
import type { ExpenseItem } from '@/schemas/expense.schema'

describe('generateDescriptionFromItems', () => {
  const createItem = (name: string): ExpenseItem => ({
    id: '1',
    name,
    quantity: 1,
    unitPrice: 1,
    total: 1
  })

  it('returns empty string for empty items', () => {
    expect(generateDescriptionFromItems([])).toBe('')
  })

  it('returns single item name', () => {
    expect(generateDescriptionFromItems([createItem('Milk')])).toBe('Milk')
  })

  it('returns two item names comma separated', () => {
    expect(generateDescriptionFromItems([createItem('Milk'), createItem('Bread')])).toBe(
      'Milk, Bread'
    )
  })

  it('returns summary for 3 items', () => {
    const items = [createItem('Milk'), createItem('Bread'), createItem('Eggs')]
    expect(generateDescriptionFromItems(items)).toBe('Milk, Bread, and 1 other')
  })

  it('returns summary for 4 items', () => {
    const items = [
      createItem('Milk'),
      createItem('Bread'),
      createItem('Eggs'),
      createItem('Cheese')
    ]
    expect(generateDescriptionFromItems(items)).toBe('Milk, Bread, and 2 others')
  })

  it('ignores empty names', () => {
    const items = [createItem('Milk'), createItem(''), createItem('Bread')]
    expect(generateDescriptionFromItems(items)).toBe('Milk, Bread')
  })
})
