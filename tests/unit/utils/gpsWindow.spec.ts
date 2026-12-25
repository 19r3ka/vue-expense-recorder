import { describe, expect, it } from 'vitest'
import { shouldCaptureGps } from '@/utils/gpsWindow'
describe('shouldCaptureGps', () => {
  const now = '2026-01-15T12:05:00.000Z'
  it('handles window boundaries', () => {
    expect(shouldCaptureGps('2026-01-15T12:00:01.000Z', now)).toBe(true)
    expect(shouldCaptureGps('2026-01-15T12:00:00.000Z', now)).toBe(false)
    expect(shouldCaptureGps('2026-01-15T12:06:00.000Z', now)).toBe(false)
    expect(shouldCaptureGps('invalid', now)).toBe(false)
  })
})
