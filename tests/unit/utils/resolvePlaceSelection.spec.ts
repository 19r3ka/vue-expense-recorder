import { describe, expect, it } from 'vitest'
import { resolvePlaceSelection } from '@/utils/resolvePlaceSelection'
describe('resolvePlaceSelection', () => {
  it('returns one of chip selection or free text', () => {
    expect(resolvePlaceSelection({ place_id: 'p1' })).toEqual({ place_id: 'p1' })
    expect(resolvePlaceSelection({ place_label_override: 'Market' })).toEqual({
      place_label_override: 'Market'
    })
  })
  it('throws on empty or invalid selection', () => {
    expect(() => resolvePlaceSelection({})).toThrow()
    expect(() =>
      resolvePlaceSelection({ place_id: 'p1', place_label_override: 'Market' })
    ).toThrow()
    expect(() => resolvePlaceSelection(null)).toThrow()
  })
})
