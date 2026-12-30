import { db } from '@/db/dexie'
import type { ConflictRow, OutboxRow, SyncEvent } from '@/db/syncTypes'
import { resolveConflict, toConflictSnapshot, type ConflictSnapshot } from './conflicts'

export interface SyncClientOptions {
  apiBase: string
  token?: string
  fetchImpl?: typeof fetch
  limit?: number
}

export interface PushResult {
  sent: number
  acked: number
  failed: number
  results: Array<{ event_id: string; status: string; reason?: string }>
  error?: string
}

export interface PullResult {
  applied: number
  skipped: number
  invalid: number
  cursor: number
  applied_seq: number
}

const VALID_ENTITY = new Set(['expense', 'place', 'rate'])

export function validateIncomingEvent(event: unknown): event is SyncEvent {
  if (!event || typeof event !== 'object' || Array.isArray(event)) return false
  const e = event as Record<string, unknown>
  if (typeof e.event_id !== 'string' || !e.event_id) return false
  if (typeof e.device_id !== 'string' || !e.device_id) return false
  if (typeof e.entity_type !== 'string' || !VALID_ENTITY.has(e.entity_type)) return false
  if (typeof e.entity_id !== 'string' || !e.entity_id) return false
  if (!Number.isInteger(e.entity_version) || Number(e.entity_version) < 1) return false
  if (e.op !== 'upsert' && e.op !== 'tombstone') return false
  if (e.schema_version !== 5) return false
  if (typeof e.schema_hash !== 'string' || !e.schema_hash) return false
  if (typeof e.created_at !== 'string' || !e.created_at) return false
  if (e.op === 'tombstone' && e.payload !== null && e.payload !== undefined) return false
  if (
    e.op === 'upsert' &&
    (!e.payload || typeof e.payload !== 'object' || Array.isArray(e.payload))
  ) {
    return false
  }
  return true
}

function toEnvelope(row: OutboxRow): SyncEvent {
  const event: SyncEvent = {
    event_id: row.event_id,
    device_id: row.device_id,
    entity_type: row.entity_type,
    entity_id: row.entity_id,
    entity_version: row.entity_version,
    op: row.op,
    payload: row.payload,
    schema_version: row.schema_version,
    schema_hash: row.schema_hash,
    created_at: row.created_at
  }
  if (row.seq !== undefined) event.seq = row.seq
  return event
}

async function resolveToken(token?: string): Promise<string> {
  if (token) return token
  const device = (await db.device.toArray())[0]
  if (!device?.sync_token) throw new Error('missing sync token in Dexie device table')
  return device.sync_token
}

async function getMeta(key: string): Promise<string | null> {
  const row = await db.sync_meta.get(key)
  return row?.value ?? null
}

async function setMeta(key: string, value: string): Promise<void> {
  await db.sync_meta.put({ key, value })
}

export async function pushOutbox(options: SyncClientOptions): Promise<PushResult> {
  const fetchImpl = options.fetchImpl ?? fetch
  const rows = (await db.outbox.toArray()).filter(
    (row) => row.status === 'pending' || row.status === 'sent'
  )
  if (rows.length === 0) {
    return { sent: 0, acked: 0, failed: 0, results: [] }
  }

  let token: string
  try {
    token = await resolveToken(options.token)
  } catch (error) {
    return {
      sent: 0,
      acked: 0,
      failed: rows.length,
      results: [],
      error: error instanceof Error ? error.message : 'missing sync token'
    }
  }

  const sentRows: OutboxRow[] = rows.map((row) => ({
    ...row,
    status: 'sent',
    attempts: row.attempts + 1
  }))
  for (const row of sentRows) await db.outbox.put(row)

  try {
    const response = await fetchImpl(`${options.apiBase.replace(/\/$/, '')}/events`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ events: sentRows.map(toEnvelope) })
    })
    if (!response.ok) throw new Error(`push failed with HTTP ${response.status}`)
    const payload = (await response.json()) as
      | { results?: Array<{ event_id: string; status: string; reason?: string }> }
      | Array<{ event_id: string; status: string; reason?: string }>
    const results = Array.isArray(payload) ? payload : payload.results ?? []
    const byId = new Map(results.map((result) => [result.event_id, result]))
    let acked = 0
    let failed = 0
    for (const row of sentRows) {
      const result = byId.get(row.event_id)
      if (result?.status === 'accepted') {
        await db.outbox.put({ ...row, status: 'acked', last_error: null })
        acked += 1
      } else if (result?.status === 'rejected') {
        await db.outbox.put({
          ...row,
          status: 'failed',
          last_error: result.reason ?? 'rejected'
        })
        failed += 1
      } else {
        await db.outbox.put({ ...row, status: 'pending', last_error: 'no ack' })
      }
    }
    return { sent: sentRows.length, acked, failed, results }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'push failed'
    for (const row of sentRows) {
      await db.outbox.put({ ...row, status: 'pending', last_error: message })
    }
    return {
      sent: 0,
      acked: 0,
      failed: sentRows.length,
      results: [],
      error: message
    }
  }
}

async function getLocalSnapshot(
  entityType: string,
  entityId: string
): Promise<ConflictSnapshot | null> {
  if (entityType === 'expense') {
    const row = (await db.expenses.get(entityId)) as Record<string, unknown> | undefined
    if (!row) return null
    return {
      event_id: `local:expense:${entityId}`,
      device_id: String(row.device_id ?? 'local'),
      entity_version: Number(row.version ?? 1),
      op: row.deleted_at ? 'tombstone' : 'upsert',
      payload: row.deleted_at ? null : row,
      schema_hash: `local:${String(row.version ?? 1)}:${String(row.updated_at ?? '')}`
    }
  }
  if (entityType === 'place') {
    const row = (await db.places.get(entityId)) as Record<string, unknown> | undefined
    if (!row) return null
    return {
      event_id: `local:place:${entityId}`,
      device_id: String(row.device_id ?? 'local'),
      entity_version: Number(row.version ?? 1),
      op: row.deleted_at ? 'tombstone' : 'upsert',
      payload: row.deleted_at ? null : row,
      schema_hash: `local:${String(row.version ?? 1)}:${String(row.updated_at ?? '')}`
    }
  }
  const rateRows = (await db.rates.toArray()) as unknown as Array<Record<string, unknown>>
  const rate = rateRows.find((r) => `${String(r.currency)}:${String(r.date)}` === entityId)
  if (!rate) return null
  return {
    event_id: `local:rate:${entityId}`,
    device_id: String(rate.device_id ?? 'local'),
    entity_version: Number(rate.version ?? 1),
    op: 'upsert',
    payload: rate,
    schema_hash: `local:${String(rate.updated_at ?? '')}`
  }
}

async function applyEventLocally(
  event: SyncEvent,
  nowIso: string
): Promise<{
  applied: boolean
  archived: boolean
}> {
  const local = await getLocalSnapshot(event.entity_type, event.entity_id)
  const incoming = toConflictSnapshot(event)
  const resolution = resolveConflict(local, incoming)

  if (resolution.archiveLoser && resolution.loser) {
    const conflict: ConflictRow = {
      id: crypto.randomUUID(),
      entity_type: event.entity_type,
      entity_id: event.entity_id,
      loser_payload: resolution.loser as unknown as Record<string, unknown>,
      winner_version: resolution.winner.entity_version,
      winner_device_id: resolution.winner.device_id,
      archived_at: nowIso
    }
    await db.conflicts.put(conflict)
  }

  if (!resolution.applyIncoming) return { applied: false, archived: resolution.archiveLoser }

  if (event.entity_type === 'expense') {
    if (event.op === 'upsert' && event.payload) {
      await db.expenses.put({ ...event.payload, id: event.entity_id } as never)
    } else {
      const current = (await db.expenses.get(event.entity_id)) as
        | Record<string, unknown>
        | undefined
      if (current) {
        await db.expenses.put({
          ...current,
          deleted_at: event.created_at ?? nowIso,
          updated_at: nowIso,
          version: event.entity_version
        } as never)
      }
    }
  } else if (event.entity_type === 'place') {
    if (event.op === 'upsert' && event.payload) {
      await db.places.put({ ...event.payload, id: event.entity_id } as never)
    } else {
      const current = (await db.places.get(event.entity_id)) as Record<string, unknown> | undefined
      if (current) {
        await db.places.put({
          ...current,
          deleted_at: event.created_at ?? nowIso,
          updated_at: nowIso
        } as never)
      }
    }
  } else if (event.op === 'upsert' && event.payload) {
    await db.rates.put({ ...event.payload } as never)
  }
  return { applied: true, archived: resolution.archiveLoser }
}

export async function pullEvents(options: SyncClientOptions): Promise<PullResult> {
  const fetchImpl = options.fetchImpl ?? fetch
  const token = await resolveToken(options.token)
  const cursorValue = Number((await getMeta('pull_cursor')) ?? '0')
  const appliedSeqValue = Number((await getMeta('applied_seq')) ?? '0')
  const seen = new Set<string>(JSON.parse((await getMeta('seen_event_ids')) ?? '[]') as string[])

  const response = await fetchImpl(
    `${options.apiBase.replace(/\/$/, '')}/events?cursor=${cursorValue}&limit=${options.limit ?? 100}`,
    { headers: { authorization: `Bearer ${token}` } }
  )
  if (!response.ok) throw new Error(`pull failed with HTTP ${response.status}`)

  const payload = (await response.json()) as SyncEvent[] | { events?: SyncEvent[] }
  const rawEvents = Array.isArray(payload) ? payload : payload.events ?? []
  const valid: SyncEvent[] = []
  let invalid = 0
  for (const raw of rawEvents) {
    if (validateIncomingEvent(raw)) valid.push(raw)
    else invalid += 1
  }
  valid.sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0))

  let applied = 0
  let skipped = 0
  let cursor = cursorValue
  let applied_seq = appliedSeqValue
  for (const event of valid) {
    if (seen.has(event.event_id) || (event.seq !== undefined && event.seq <= appliedSeqValue)) {
      skipped += 1
      continue
    }
    const result = await applyEventLocally(event, new Date().toISOString())
    if (result.applied) applied += 1
    else skipped += 1
    seen.add(event.event_id)
    if (event.seq !== undefined) {
      cursor = Math.max(cursor, event.seq)
      applied_seq = Math.max(applied_seq, event.seq)
    }
  }

  const recentSeen = [...seen].slice(-1000)
  await setMeta('pull_cursor', String(cursor))
  await setMeta('applied_seq', String(applied_seq))
  await setMeta('seen_event_ids', JSON.stringify(recentSeen))
  if (applied > 0) await setMeta('last_success_at', new Date().toISOString())
  return { applied, skipped, invalid, cursor, applied_seq }
}
