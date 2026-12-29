import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/db/dexie'
import {
  createExpenseEvent,
  createPlaceEvent,
  getDeviceId,
  markOutboxAcked,
  markOutboxSent,
  retryOutboxEvent,
  tombstoneExpenseEvent,
  updateExpenseEvent,
  writeExpensesBulk,
  writeRateEvent
} from '@/db/events'

const baseExpense = {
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

describe('C3 device and event layer', () => {
  beforeEach(async () => {
    await db.open()
    await Promise.all([
      db.expenses.clear(),
      db.places.clear(),
      db.rates.clear(),
      db.outbox.clear(),
      db.conflicts.clear(),
      db.device.clear(),
      db.sync_meta.clear()
    ])
  })

  it('creates one stable device id across reload', async () => {
    const first = await getDeviceId()
    expect(first).toMatch(/^[0-9a-f-]{36}$/)
    db.close()
    await db.open()
    expect(await getDeviceId()).toBe(first)
    expect(await db.device.count()).toBe(1)
  })

  it('builds event envelope and atomically appends outbox with expense change', async () => {
    const event = await createExpenseEvent(baseExpense)
    expect(event).toMatchObject({
      entity_type: 'expense',
      entity_id: baseExpense.id,
      entity_version: 1,
      op: 'upsert',
      schema_version: 5
    })
    expect(event?.schema_hash).toMatch(/^[0-9a-f]+$/)
    expect(await db.expenses.get(baseExpense.id)).toMatchObject(baseExpense)
    const outbox = await db.outbox.get(event!.event_id)
    expect(outbox).toMatchObject({ event_id: event!.event_id, status: 'pending', attempts: 0 })
  })

  it('emits one event for update, tombstone, place, rate and bulk writes', async () => {
    const created = await createExpenseEvent(baseExpense)
    const updated = await updateExpenseEvent({ ...baseExpense, version: 2, note: 'edited' })
    const deleted = await tombstoneExpenseEvent({
      ...baseExpense,
      version: 3,
      deleted_at: '2026-12-29T18:00:00.000Z'
    })
    expect(created?.op).toBe('upsert')
    expect(updated?.entity_version).toBe(2)
    expect(deleted).toMatchObject({ op: 'tombstone', payload: null, entity_version: 3 })

    const place = await createPlaceEvent({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Home',
      lat: 6.13,
      lng: 1.22,
      radius_m: 50,
      updated_at: '2026-12-29T17:00:00.000Z',
      deleted_at: null
    })
    const rate = await writeRateEvent(
      { currency: 'EUR', date: '2026-01-15', rate_micro: 655957000, updated_at: 'x' },
      true
    )
    expect(place?.entity_type).toBe('place')
    expect(rate?.entity_id).toBe('EUR:2026-01-15')
    await db.outbox.clear()
    const bulk = await writeExpensesBulk([
      { ...baseExpense, id: '44444444-4444-4444-8444-444444444444' },
      { ...baseExpense, id: '55555555-5555-4555-8555-555555555555' }
    ])
    expect(bulk).toHaveLength(2)
    expect(await db.outbox.count()).toBe(2)
    expect(await db.expenses.count()).toBe(3)
  })

  it('tracks outbox pending -> sent -> acked and retries without a second logical event', async () => {
    const event = await createExpenseEvent(baseExpense)
    const id = event!.event_id
    expect((await db.outbox.get(id))?.status).toBe('pending')
    await markOutboxSent(id)
    expect((await db.outbox.get(id))?.status).toBe('sent')
    await retryOutboxEvent(id)
    expect((await db.outbox.get(id))?.status).toBe('pending')
    expect(await db.outbox.count()).toBe(1)
    await markOutboxSent(id)
    await markOutboxAcked(id)
    const row = await db.outbox.get(id)
    expect(row?.status).toBe('acked')
    expect(row?.attempts).toBe(2)
    expect(await db.outbox.count()).toBe(1)
  })
})
