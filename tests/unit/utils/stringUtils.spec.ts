import { describe, it, expect } from 'vitest'
import {
  generateDescriptionFromItems,
  toSnakeCase,
  toCamelCase,
  capitalize
} from '@/utils/stringUtils'

describe('stringUtils', () => {
  describe('toSnakeCase', () => {
    it('converts spaces to underscores', () => {
      expect(toSnakeCase('Hello World')).toBe('hello_world')
    })
    it('converts slashes to underscores', () => {
      expect(toSnakeCase('Food / Drinks')).toBe('food_drinks')
    })
    it('handles multiple spaces', () => {
      expect(toSnakeCase('  Multiple   Spaces  ')).toBe('_multiple_spaces_')
    })
  })

  describe('toCamelCase', () => {
    it('converts PascalCase to camelCase', () => {
      expect(toCamelCase('PascalCase')).toBe('pascalCase')
    })
    it('leaves camelCase alone', () => {
      expect(toCamelCase('alreadyCamel')).toBe('alreadyCamel')
    })
  })

  describe('capitalize', () => {
    it('capitalizes the first letter', () => {
      expect(capitalize('hello')).toBe('Hello')
    })
    it('handles empty string', () => {
      expect(capitalize('')).toBe('')
    })
  })

  describe('generateDescriptionFromItems', () => {
    const createItem = (description: string): { description: string } => ({
      description
    })

    it('returns empty string for empty items', () => {
      expect(generateDescriptionFromItems([])).toBe('')
      // @ts-ignore - testing invalid input
      expect(generateDescriptionFromItems(undefined as unknown as { description: string }[])).toBe(
        ''
      )
    })

    it('returns single item name', () => {
      expect(generateDescriptionFromItems([createItem('Milk')])).toBe('Milk')
    })

    it('returns two item names comma separated', () => {
      expect(generateDescriptionFromItems([createItem('Milk'), createItem('Bread')])).toBe(
        'Milk & Bread'
      )
    })

    it('returns summary for 3 items', () => {
      const items = [createItem('Milk'), createItem('Bread'), createItem('Eggs')]
      expect(generateDescriptionFromItems(items)).toBe('Milk, Bread & 1 more')
    })

    it('returns summary for 4 items', () => {
      const items = [
        createItem('Milk'),
        createItem('Bread'),
        createItem('Eggs'),
        createItem('Cheese')
      ]
      expect(generateDescriptionFromItems(items)).toBe('Milk, Bread & 2 more')
    })

    it('ignores empty names', () => {
      const items = [createItem('Milk'), createItem('  '), createItem('Bread')]
      expect(generateDescriptionFromItems(items)).toBe('Milk & Bread')
    })

    it('returns empty string if all names are empty', () => {
      const items = [createItem(''), createItem(' ')]
      expect(generateDescriptionFromItems(items)).toBe('')
    })
  })
})
