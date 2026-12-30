import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '@/db/dexie'
import { createExpenseEvent } from '@/db/events'
import { pullEvents, pushOutbox } from '@/sync/client'

const expense = {
  id: '11111111-1111-4111-8111-111111111111',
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

function response(body: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: async () => body
  } as Response
}

describe('C5.2/C5.3 sync client', () => {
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
      sync_token: 'token'
    })
  })

  it('push marks accepted events acked', async () => {
    const event = await createExpenseEvent(expense)
    const fetchImpl = vi.fn(async () =>
      response({ results: [{ event_id: event!.event_id, status: 'accepted', seq: 1 }] })
    )
    const result = await pushOutbox({ apiBase: 'https://pi', fetchImpl: fetchImpl as never })
    expect(result.acked).toBe(1)
    expect((await db.outbox.get(event!.event_id))?.status).toBe('acked')
  })

  it('push without ack leaves event pending', async () => {
    const event = await createExpenseEvent(expense)
    const fetchImpl = vi.fn(async () => response({ results: [] }))
    await pushOutbox({ apiBase: 'https://pi', fetchImpl: fetchImpl as never })
    const row = await db.outbox.get(event!.event_id)
    expect(row?.status).toBe('pending')
    expect(row?.last_error).toBe('no ack')
  })

  it('push transport failure leaves event pending', async () => {
    const event = await createExpenseEvent(expense)
    const fetchImpl = vi.fn(async () => {
      throw new Error('network down')
    })
    const result = await pushOutbox({ apiBase: 'https://pi', fetchImpl: fetchImpl as never })
    expect(result.failed).toBe(1)
    expect((await db.outbox.get(event!.event_id))?.status).toBe('pending')
  })

  it('pull validates, applies once, and repeated pulls apply nothing new', async () => {
    const incoming = {
      event_id: 'evt-1',
      device_id: 'dev-remote',
      entity_type: 'expense',
      entity_id: expense.id,
      entity_version: 1,
      op: 'upsert',
      payload: expense,
      schema_version: 5,
      schema_hash: 'remote-hash',
      created_at: '2026-12-29T17:01:00.000Z',
      seq: 1
    }
    const fetchImpl = vi.fn(async () => response({ events: [incoming, { bad: true }] }))
    const first = await pullEvents({ apiBase: 'https://pi', fetchImpl: fetchImpl as never })
    expect(first.applied).toBe(1)
    expect(first.invalid).toBe(1)
    expect(await db.expenses.count()).toBe(1)
    const second = await pullEvents({ apiBase: 'https://pi', fetchImpl: fetchImpl as never })
    expect(second.applied).toBe(0)
    expect(second.skipped).toBeGreaterThanOrEqual(1)
    expect(await db.expenses.count()).toBe(1)
  })
})
