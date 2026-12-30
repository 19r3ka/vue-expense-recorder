import { randomUUID } from 'node:crypto'
import { withTransaction } from './db.js'

const ENTITY_TYPES = new Set(['expense', 'place', 'rate'])
const OPS = new Set(['upsert', 'tombstone'])

export function validateEvent(event) {
  if (!event || typeof event !== 'object' || Array.isArray(event)) return 'malformed payload'
  if (typeof event.event_id !== 'string' || !event.event_id) return 'missing event_id'
  if (typeof event.device_id !== 'string' || !event.device_id) return 'missing device_id'
  if (!ENTITY_TYPES.has(event.entity_type)) return 'invalid entity_type'
  if (typeof event.entity_id !== 'string' || !event.entity_id) return 'missing entity_id'
  if (!Number.isInteger(event.entity_version) || event.entity_version < 1) {
    return 'invalid entity_version'
  }
  if (!OPS.has(event.op)) return 'invalid op'
  if (event.schema_version !== 5) return 'unsupported schema_version'
  if (typeof event.schema_hash !== 'string' || !event.schema_hash) return 'missing schema_hash'
  if (typeof event.created_at !== 'string' || !event.created_at) return 'missing created_at'
  if (event.op === 'tombstone' && event.payload !== null && event.payload !== undefined) {
    return 'tombstone payload must be null'
  }
  if (
    event.op === 'upsert' &&
    (!event.payload || typeof event.payload !== 'object' || Array.isArray(event.payload))
  ) {
    return 'upsert payload must be an object'
  }
  return null
}

function tupleGreater(incoming, current) {
  if (!current) return true
  if (incoming.entity_version !== current.version) {
    return incoming.entity_version > current.version
  }
  return incoming.device_id > current.device_id
}

export function ingestEvents(db, events, nowIso = new Date().toISOString()) {
  if (!Array.isArray(events))
    return [{ event_id: null, status: 'rejected', reason: 'events must be an array' }]
  const results = []
  const findEvent = db.prepare('SELECT seq, schema_hash FROM events WHERE event_id = ?')
  const findCurrent = db.prepare(
    'SELECT device_id, version, op, payload, schema_hash, seq FROM entity_versions WHERE entity_type = ? AND entity_id = ?'
  )
  const insertEvent = db.prepare(
    `INSERT INTO events (event_id, device_id, entity_type, entity_id, entity_version, op, payload, schema_version, schema_hash, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
  const upsertDevice = db.prepare(
    `INSERT INTO devices (id, first_seen_at, last_seen_at) VALUES (?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET last_seen_at = excluded.last_seen_at`
  )
  const upsertVersion = db.prepare(
    `INSERT INTO entity_versions (entity_type, entity_id, device_id, version, op, payload, schema_hash, updated_at, seq)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(entity_type, entity_id) DO UPDATE SET
       device_id = excluded.device_id,
       version = excluded.version,
       op = excluded.op,
       payload = excluded.payload,
       schema_hash = excluded.schema_hash,
       updated_at = excluded.updated_at,
       seq = excluded.seq`
  )
  const insertConflict = db.prepare(
    `INSERT INTO conflicts (id, entity_type, entity_id, loser_payload, winner_version, winner_device_id, archived_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )

  for (const event of events) {
    const eventId = event && typeof event.event_id === 'string' ? event.event_id : null
    const validationError = validateEvent(event)
    if (validationError) {
      results.push({ event_id: eventId, status: 'rejected', reason: validationError })
      continue
    }

    try {
      const result = withTransaction(db, () => {
        const existingEvent = findEvent.get(event.event_id)
        if (existingEvent) {
          if (existingEvent.schema_hash !== event.schema_hash) {
            return { event_id: event.event_id, status: 'rejected', reason: 'idempotency_conflict' }
          }
          return {
            event_id: event.event_id,
            status: 'accepted',
            seq: Number(existingEvent.seq),
            duplicate: true
          }
        }

        const payloadJson = event.payload === null ? null : JSON.stringify(event.payload)
        const inserted = insertEvent.run(
          event.event_id,
          event.device_id,
          event.entity_type,
          event.entity_id,
          event.entity_version,
          event.op,
          payloadJson,
          event.schema_version,
          event.schema_hash,
          event.created_at
        )
        const seq = Number(inserted.lastInsertRowid)
        upsertDevice.run(event.device_id, nowIso, nowIso)

        const current = findCurrent.get(event.entity_type, event.entity_id)
        if (tupleGreater(event, current)) {
          upsertVersion.run(
            event.entity_type,
            event.entity_id,
            event.device_id,
            event.entity_version,
            event.op,
            payloadJson,
            event.schema_hash,
            nowIso,
            seq
          )
        } else if (!current || current.schema_hash !== event.schema_hash) {
          const loser = {
            op: event.op,
            version: event.entity_version,
            device_id: event.device_id,
            payload: event.payload ?? null,
            event_id: event.event_id,
            schema_hash: event.schema_hash,
            created_at: event.created_at
          }
          insertConflict.run(
            randomUUID(),
            event.entity_type,
            event.entity_id,
            JSON.stringify(loser),
            current.version,
            current.device_id,
            nowIso
          )
        }
        return { event_id: event.event_id, status: 'accepted', seq }
      })
      results.push(result)
    } catch (error) {
      results.push({
        event_id: eventId,
        status: 'rejected',
        reason: error instanceof Error ? error.message : 'ingestion error'
      })
    }
  }
  return results
}
