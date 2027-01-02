import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '@/db/dexie'
import { createExpenseEvent } from '@/db/events'
import { startSync, type SyncScheduler } from '@/sync/scheduler'

const token = 'a'.repeat(64)

function makeExpense(id: string) {
  return {
    id,
    version: 1,
    created_at: '2026-12-29T17:00:00.000Z',
    updated_at: '2026-12-29T17:00:00.000Z',
    deleted_at: null,
    occurred_on: '2026-01-15',
    amount_original: 1500,
    currency: 'XOF',
    category: 'Food',
    category_source: 'manual',
    place_id: null,
    place_label_override: null,
    location: null,
    note: null
  }
}

function jsonResponse(body: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: async () => body
  } as Response
}

function createFetchMock() {
  const postBodies: Array<{ events: Array<{ event_id: string }> }> = []
  const fetchImpl = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
    if (init?.method === 'POST') {
      const body = JSON.parse(String(init.body)) as { events: Array<{ event_id: string }> }
      postBodies.push(body)
      return jsonResponse({
        results: body.events.map((event) => ({ event_id: event.event_id, status: 'accepted' }))
      })
    }
    return jsonResponse({ events: [] })
  })
  return { fetchImpl, postBodies }
}

async function waitFor(check: () => boolean, timeoutMs: number): Promise<void> {
  const start = Date.now()
  while (!check()) {
    if (Date.now() - start >= timeoutMs) {
      throw new Error(`condition not met within ${timeoutMs}ms`)
    }
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
}

describe('sync scheduler', () => {
  const schedulers: SyncScheduler[] = []

  beforeEach(async () => {
    await db.open()
    await Promise.all([
      db.expenses.clear(),
      db.outbox.clear(),
      db.device.clear(),
      db.conflicts.clear(),
      db.sync_meta.clear(),
      db.places.clear(),
      db.rates.clear()
    ])
    await db.device.put({
      id: 'dev-local',
      created_at: '2026-12-29T17:00:00.000Z',
      sync_token: token
    })
  })

  afterEach(() => {
    for (const scheduler of schedulers.splice(0)) scheduler.stop()
    vi.restoreAllMocks()
  })

  it('pushes once within 2 seconds after an expense save', async () => {
    const { fetchImpl, postBodies } = createFetchMock()
    const scheduler = startSync({ apiBase: 'https://pi', fetchImpl: fetchImpl as never })
    schedulers.push(scheduler)
    await scheduler.trigger()
    fetchImpl.mockClear()
    postBodies.length = 0

    await createExpenseEvent(makeExpense('11111111-1111-4111-8111-111111111111'))

    await waitFor(() => postBodies.length === 1, 2000)
    expect(postBodies).toHaveLength(1)
    expect(postBodies[0].events).toHaveLength(1)
  })

  it('coalesces two quick expense saves into one push', async () => {
    const { fetchImpl, postBodies } = createFetchMock()
    const scheduler = startSync({ apiBase: 'https://pi', fetchImpl: fetchImpl as never })
    schedulers.push(scheduler)
    await scheduler.trigger()
    fetchImpl.mockClear()
    postBodies.length = 0

    await createExpenseEvent(makeExpense('11111111-1111-4111-8111-111111111111'))
    await createExpenseEvent(makeExpense('22222222-2222-4222-8222-222222222222'))

    await waitFor(() => postBodies.length === 1, 2000)
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(postBodies).toHaveLength(1)
    expect(postBodies[0].events).toHaveLength(2)
  })

  it('skips without requests and logs one line when no token is saved', async () => {
    await db.device.clear()
    const { fetchImpl } = createFetchMock()
    const log = vi.fn()
    const scheduler = startSync({
      apiBase: 'https://pi',
      fetchImpl: fetchImpl as never,
      log
    })
    schedulers.push(scheduler)

    await scheduler.trigger()
    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(fetchImpl).not.toHaveBeenCalled()
    expect(log).toHaveBeenCalledWith('sync skipped: no token')
  })

  it('runs a cycle on the browser online event', async () => {
    const { fetchImpl } = createFetchMock()
    const scheduler = startSync({ apiBase: 'https://pi', fetchImpl: fetchImpl as never })
    schedulers.push(scheduler)
    await scheduler.trigger()
    fetchImpl.mockClear()

    window.dispatchEvent(new Event('online'))

    await waitFor(() => fetchImpl.mock.calls.length > 0, 500)
    expect(fetchImpl).toHaveBeenCalled()
  })
})
