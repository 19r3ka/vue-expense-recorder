export interface BackoffOptions {
  baseMs?: number
  capMs?: number
}

export class ExponentialBackoff {
  private attempt = 0
  private readonly baseMs: number
  private readonly capMs: number

  constructor(options: BackoffOptions = {}) {
    this.baseMs = options.baseMs ?? 1000
    this.capMs = options.capMs ?? 300000
  }

  get attempts(): number {
    return this.attempt
  }

  nextDelay(): number {
    const delay = Math.min(this.capMs, this.baseMs * 2 ** this.attempt)
    this.attempt += 1
    return delay
  }

  onFailure(): number {
    return this.nextDelay()
  }

  reset(): void {
    this.attempt = 0
  }

  resume(): void {
    this.reset()
  }
}

export function backoffDelay(attempt: number, options: BackoffOptions = {}): number {
  const baseMs = options.baseMs ?? 1000
  const capMs = options.capMs ?? 300000
  if (attempt <= 0) return baseMs
  return Math.min(capMs, baseMs * 2 ** (attempt - 1))
}
