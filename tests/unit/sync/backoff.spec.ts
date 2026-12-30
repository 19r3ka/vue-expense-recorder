import { describe, expect, it } from 'vitest'
import { backoffDelay, ExponentialBackoff } from '@/sync/backoff'

describe('C5.4 exponential backoff', () => {
  it('grows exponentially on failure and caps at max', () => {
    const backoff = new ExponentialBackoff({ baseMs: 1000, capMs: 5000 })
    expect(backoff.onFailure()).toBe(1000)
    expect(backoff.onFailure()).toBe(2000)
    expect(backoff.onFailure()).toBe(4000)
    expect(backoff.onFailure()).toBe(5000)
    expect(backoff.onFailure()).toBe(5000)
    expect(backoff.attempts).toBe(5)
  })

  it('resumes on startup/reconnect by resetting attempts', () => {
    const backoff = new ExponentialBackoff({ baseMs: 1000, capMs: 8000 })
    backoff.onFailure()
    backoff.onFailure()
    expect(backoff.nextDelay()).toBe(4000)
    backoff.resume()
    expect(backoff.attempts).toBe(0)
    expect(backoff.onFailure()).toBe(1000)
    expect(backoffDelay(3, { baseMs: 1000, capMs: 1500 })).toBe(1500)
  })
})
