import { describe, expect, it } from 'vitest'
import router from '@/router'
describe('router recent', () => {
  it('resolves recent route', () => {
    expect(router.resolve('/recent').name).toBe('recent')
  })
})
