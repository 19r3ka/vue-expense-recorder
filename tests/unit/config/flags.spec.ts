import { describe, expect, it } from 'vitest'
import { LEGACY_DASHBOARD, LEGACY_INSIGHTS } from '@/config/flags'
import router from '@/router'
describe('legacy dashboard flag', () => {
  it('defaults true and routes stay registered', () => {
    expect(LEGACY_DASHBOARD).toBe(true)
    expect(LEGACY_INSIGHTS).toBe(false)
    expect(router.resolve('/').name).toBe('dashboard')
    expect(router.resolve('/stats').name).toBe('stats')
  })
})
