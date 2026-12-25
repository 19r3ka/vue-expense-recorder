import { describe, expect, it } from 'vitest'
import { applyOcrCategory, isValidOcrCategory } from '@/utils/ocrHeuristics'
describe('OCR category guard', () => {
  it('rejects invalid labels and never overwrites user selection', () => {
    expect(isValidOcrCategory('Food')).toBe(true)
    expect(isValidOcrCategory('Nope')).toBe(false)
    expect(applyOcrCategory('Personal', 'Food')).toBe('Personal')
    expect(applyOcrCategory(null, 'Food')).toBe('Food')
    expect(applyOcrCategory(null, 'Nope')).toBeNull()
  })
})
