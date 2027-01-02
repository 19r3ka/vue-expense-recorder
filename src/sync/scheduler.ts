import type { Transaction } from 'dexie'
import { db } from '@/db/dexie'
import { pullEvents, pushOutbox, type SyncClientOptions } from '@/sync/client'

export interface SyncSchedulerOptions extends SyncClientOptions {
  debounceMs?: number
  intervalMs?: number
  eventTarget?: EventTarget
  log?: (message: string) => void
}

export interface SyncScheduler {
  stop: () => void
  trigger: () => Promise<void>
}

type TableHook = {
  (eventName: string, subscriber: (...args: unknown[]) => void): void
  (eventName: string): { unsubscribe: (fn: (...args: unknown[]) => void) => void }
}

const SYNC_SKIPPED_NO_TOKEN = 'sync skipped: no token'

export function startSync(options: SyncSchedulerOptions): SyncScheduler {
  const debounceMs = options.debounceMs ?? 1000
  const intervalMs = options.intervalMs ?? 60_000
  const log = options.log ?? ((message: string) => console.log(message))
  const eventTarget = options.eventTarget ?? (typeof window !== 'undefined' ? window : undefined)
  const tableHook = (db.expenses as unknown as { hook?: TableHook }).hook

  let stopped = false
  let inFlight: Promise<void> | null = null
  let debounceTimer: ReturnType<typeof setTimeout> | null = null
  let intervalTimer: ReturnType<typeof setInterval> | null = null
  let hooksAttached = false

  async function resolveSavedToken(): Promise<string | null> {
    if (options.token) return options.token
    if (!db.device || typeof db.device.toArray !== 'function') return null
    const rows = await db.device.toArray()
    const token = rows.find((row) => row.sync_token)?.sync_token
    return token || null
  }

  async function runCycle(): Promise<void> {
    if (stopped) return
    if (inFlight) return inFlight

    inFlight = (async () => {
      try {
        const token = await resolveSavedToken()
        if (!token) {
          log(SYNC_SKIPPED_NO_TOKEN)
          return
        }
        const cycleOptions: SyncClientOptions = { ...options, token }
        await pushOutbox(cycleOptions)
        await pullEvents(cycleOptions)
      } catch (error) {
        if (!stopped) {
          const message = error instanceof Error ? error.message : 'sync cycle failed'
          console.warn(`sync cycle failed: ${message}`)
        }
      } finally {
        inFlight = null
      }
    })()

    return inFlight
  }

  function scheduleDebounced(): void {
    if (stopped) return
    if (debounceTimer !== null) clearTimeout(debounceTimer)
    debounceTimer = setTimeout(() => {
      debounceTimer = null
      void runCycle()
    }, debounceMs)
  }

  const onExpenseCreating = (...args: unknown[]) => {
    const transaction = args[2] as Transaction | undefined
    transaction?.on('complete', scheduleDebounced)
  }

  const onExpenseUpdating = (...args: unknown[]) => {
    const transaction = args[3] as Transaction | undefined
    transaction?.on('complete', scheduleDebounced)
  }

  const onOnline = () => {
    void runCycle()
  }

  if (tableHook) {
    tableHook('creating', onExpenseCreating)
    tableHook('updating', onExpenseUpdating)
    hooksAttached = true
  }

  eventTarget?.addEventListener('online', onOnline)
  intervalTimer = setInterval(() => {
    void runCycle()
  }, intervalMs)

  void runCycle()

  return {
    stop() {
      if (stopped) return
      stopped = true
      if (debounceTimer !== null) {
        clearTimeout(debounceTimer)
        debounceTimer = null
      }
      if (intervalTimer !== null) {
        clearInterval(intervalTimer)
        intervalTimer = null
      }
      eventTarget?.removeEventListener('online', onOnline)
      if (hooksAttached && tableHook) {
        tableHook('creating').unsubscribe(onExpenseCreating)
        tableHook('updating').unsubscribe(onExpenseUpdating)
        hooksAttached = false
      }
    },
    trigger: runCycle
  }
}
