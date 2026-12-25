import { describe, expect, it } from 'vitest'
import { useAutoCategorization } from '@/composables/useAutoCategorization'
describe('useAutoCategorization history', () => {
  it('ranks valid labels and rejects invalid history labels', () => {
    const { suggestFromHistory } = useAutoCategorization()
    expect(
      suggestFromHistory('lunch', [
        { key: 'lunch', category: 'Food' },
        { key: 'lunch', category: 'Personal' }
      ])
    ).toBeNull()
    expect(
      suggestFromHistory('lunch', [
        { key: 'lunch', category: 'Food' },
        { key: 'lunch', category: 'Food' },
        { key: 'lunch', category: 'Personal' }
      ])
    ).toBe('Food')
    expect(suggestFromHistory('bad', [{ key: 'bad', category: 'Nope' }])).toBeNull()
  })
})
