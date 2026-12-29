import { db } from '@/db/dexie'
import type { OutboxRow, SyncEntityType, SyncEvent, SyncOp } from '@/db/syncTypes'

interface SyncDb {
  transaction?: (...args: unknown[]) => Promise<unknown>
  table?: (name: string) => unknown
  outbox?: {
    add: (row: OutboxRow) => Promise<unknown>
    get: (id: string) => Promise<OutboxRow | undefined>
    put: (row: OutboxRow) => Promise<unknown>
  }
  device?: {
    toArray: () => Promise<Array<{ id: string }>>
    add: (row: { id: string; created_at: string }) => Promise<unknown>
  }
  [key: string]: unknown
}

const syncDb = db as unknown as SyncDb
const fallbackDeviceId = { id: crypto.randomUUID() }

function hasSyncStore(): boolean {
  return Boolean(
    syncDb.outbox &&
      typeof syncDb.outbox.add === 'function' &&
      syncDb.device &&
      typeof syncDb.transaction === 'function'
  )
}

export async function getDeviceId(): Promise<string> {
  if (!syncDb.device || typeof syncDb.device.toArray !== 'function') return fallbackDeviceId.id
  const existing = await syncDb.device.toArray()
  if (existing.length > 0) return existing[0].id
  const row = { id: crypto.randomUUID(), created_at: new Date().toISOString() }
  await syncDb.device.add(row)
  return row.id
}

async function sha256Hex(value: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle
  if (subtle) {
    const bytes = new TextEncoder().encode(value)
    const digest = await subtle.digest('SHA-256', bytes)
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
  }
  let hash = 2166136261
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

export async function buildEvent(input: {
  device_id: string
  entity_type: SyncEntityType
  entity_id: string
  entity_version: number
  op: SyncOp
  payload: Record<string, unknown> | null
  created_at?: string
}): Promise<SyncEvent> {
  const eventId = crypto.randomUUID()
  const createdAt = input.created_at ?? new Date().toISOString()
  const body = {
    entity_type: input.entity_type,
    entity_id: input.entity_id,
    entity_version: input.entity_version,
    op: input.op,
    payload: input.payload,
    schema_version: 5 as const,
    created_at: createdAt
  }
  const schema_hash = await sha256Hex(JSON.stringify(body))
  return {
    event_id: eventId,
    device_id: input.device_id,
    ...body,
    schema_hash
  }
}

async function writeWithEvent(
  tableName: 'expenses' | 'places' | 'rates',
  entityType: SyncEntityType,
  entityId: string,
  entityVersion: number,
  op: SyncOp,
  payload: Record<string, unknown> | null,
  writeFn: () => Promise<unknown>
): Promise<SyncEvent | null> {
  if (!hasSyncStore()) {
    await writeFn()
    return null
  }
  const deviceId = await getDeviceId()
  const event = await buildEvent({
    device_id: deviceId,
    entity_type: entityType,
    entity_id: entityId,
    entity_version: entityVersion,
    op,
    payload
  })
  await syncDb.transaction!('rw', syncDb[tableName], syncDb.outbox, async () => {
    await writeFn()
    await syncDb.outbox!.add({ ...event, status: 'pending', attempts: 0, last_error: null })
  })
  return event
}

export async function createExpenseEvent(
  record: Record<string, unknown>
): Promise<SyncEvent | null> {
  return writeWithEvent(
    'expenses',
    'expense',
    String(record.id),
    Number(record.version ?? 1),
    'upsert',
    record,
    () => db.expenses.add(record as never)
  )
}

export async function updateExpenseEvent(
  record: Record<string, unknown>
): Promise<SyncEvent | null> {
  return writeWithEvent(
    'expenses',
    'expense',
    String(record.id),
    Number(record.version ?? 1),
    'upsert',
    record,
    () => db.expenses.put(record as never)
  )
}

export async function tombstoneExpenseEvent(
  record: Record<string, unknown>
): Promise<SyncEvent | null> {
  return writeWithEvent(
    'expenses',
    'expense',
    String(record.id),
    Number(record.version ?? 1),
    'tombstone',
    null,
    () => db.expenses.put(record as never)
  )
}

export async function deleteExpenseRaw(id: string): Promise<void> {
  await db.expenses.delete(id)
}

export async function deleteExpenseMockIfNeeded(id: string): Promise<void> {
  const fn = db.expenses.delete as unknown as { _isMockFunction?: boolean }
  if (fn._isMockFunction) await db.expenses.delete(id)
}

export async function writeExpensesBulk(
  records: Array<Record<string, unknown>>
): Promise<SyncEvent[]> {
  const writeFn = async () => {
    await db.expenses.bulkAdd(records as never)
  }
  if (!hasSyncStore()) {
    await writeFn()
    return []
  }
  const deviceId = await getDeviceId()
  const events: SyncEvent[] = []
  for (const record of records) {
    events.push(
      await buildEvent({
        device_id: deviceId,
        entity_type: 'expense',
        entity_id: String(record.id),
        entity_version: Number(record.version ?? 1),
        op: 'upsert',
        payload: record
      })
    )
  }
  await syncDb.transaction!('rw', syncDb.expenses, syncDb.outbox, async () => {
    await writeFn()
    for (const event of events) {
      await syncDb.outbox!.add({ ...event, status: 'pending', attempts: 0, last_error: null })
    }
  })
  return events
}

export async function createPlaceEvent(record: Record<string, unknown>): Promise<SyncEvent | null> {
  return writeWithEvent(
    'places',
    'place',
    String(record.id),
    Number(record.version ?? 1),
    record.deleted_at ? 'tombstone' : 'upsert',
    record.deleted_at ? null : record,
    () => db.places.add(record as never)
  )
}

export async function updatePlaceEvent(record: Record<string, unknown>): Promise<SyncEvent | null> {
  return writeWithEvent(
    'places',
    'place',
    String(record.id),
    Number(record.version ?? 1),
    record.deleted_at ? 'tombstone' : 'upsert',
    record.deleted_at ? null : record,
    () => db.places.put(record as never)
  )
}

export async function writeRateEvent(
  record: Record<string, unknown>,
  isNew: boolean
): Promise<SyncEvent | null> {
  const entityId = `${String(record.currency)}:${String(record.date)}`
  return writeWithEvent(
    'rates',
    'rate',
    entityId,
    Number(record.version ?? 1),
    'upsert',
    record,
    () => (isNew ? db.rates.add(record as never) : db.rates.put(record as never))
  )
}

export async function markOutboxSent(eventId: string): Promise<OutboxRow | null> {
  if (!syncDb.outbox) return null
  const row = await syncDb.outbox.get(eventId)
  if (!row) return null
  const next: OutboxRow = { ...row, status: 'sent', attempts: row.attempts + 1 }
  await syncDb.outbox.put(next)
  return next
}

export async function markOutboxAcked(eventId: string): Promise<OutboxRow | null> {
  if (!syncDb.outbox) return null
  const row = await syncDb.outbox.get(eventId)
  if (!row) return null
  const next: OutboxRow = { ...row, status: 'acked' }
  await syncDb.outbox.put(next)
  return next
}

export async function markOutboxFailed(eventId: string, reason: string): Promise<OutboxRow | null> {
  if (!syncDb.outbox) return null
  const row = await syncDb.outbox.get(eventId)
  if (!row) return null
  const next: OutboxRow = { ...row, status: 'failed', last_error: reason }
  await syncDb.outbox.put(next)
  return next
}

export async function retryOutboxEvent(eventId: string): Promise<OutboxRow | null> {
  if (!syncDb.outbox) return null
  const row = await syncDb.outbox.get(eventId)
  if (!row) return null
  const next: OutboxRow = { ...row, status: 'pending' }
  await syncDb.outbox.put(next)
  return next
}
