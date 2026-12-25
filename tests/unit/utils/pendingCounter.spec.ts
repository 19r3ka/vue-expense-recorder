import { beforeEach, describe, expect, it } from 'vitest'
import {
  getPendingCount,
  incrementPending,
  markExportFailure,
  markExportSuccess,
  resetPending
} from '@/utils/pendingCounter'
describe('pending counter', () => {
  beforeEach(() => resetPending())
  it('increments, resets on export success, and preserves on failure', () => {
    expect(getPendingCount()).toBe(0)
    expect(incrementPending()).toBe(1)
    expect(incrementPending(2)).toBe(3)
    markExportFailure()
    expect(getPendingCount()).toBe(3)
    markExportSuccess()
    expect(getPendingCount()).toBe(0)
  })
})
