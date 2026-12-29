import { describe, expect, it } from 'vitest'

type Op = 'upsert' | 'tombstone'
type Snapshot = {
  version: number
  device_id: string
  op: Op
  payload: string | null
  event_id: string
  schema_hash: string
}
type OutboxStatus = 'pending' | 'sent' | 'acked' | 'failed'
type OutboxRow = { event_id: string; status: OutboxStatus; attempts: number; last_error?: string }
type ConflictRow = { id: string; loser: string }

function compareTuple(a: Snapshot, b: Snapshot): number {
  if (a.version !== b.version) return a.version - b.version
  if (a.device_id === b.device_id) return 0
  return a.device_id < b.device_id ? -1 : 1
}

function resolveConflict(
  local: Snapshot,
  incoming: Snapshot
): { winner: Snapshot; loser: Snapshot | null; quarantine?: Snapshot } {
  if (local.event_id === incoming.event_id && local.schema_hash !== incoming.schema_hash) {
    return { winner: local, loser: incoming, quarantine: incoming }
  }
  if (local.event_id === incoming.event_id && local.schema_hash === incoming.schema_hash) {
    return { winner: local, loser: null }
  }
  const cmp = compareTuple(incoming, local)
  if (cmp > 0) return { winner: incoming, loser: local }
  if (cmp < 0) return { winner: local, loser: incoming }
  if (incoming.payload === local.payload && incoming.op === local.op)
    return { winner: local, loser: null }
  return { winner: local, loser: incoming, quarantine: incoming }
}

function applyBatchAck(
  outbox: OutboxRow[],
  acks: Array<{ event_id: string; status: 'accepted' | 'rejected'; reason?: string }>
): OutboxRow[] {
  const byId = new Map(outbox.map((r) => [r.event_id, { ...r }]))
  for (const ack of acks) {
    const row = byId.get(ack.event_id)
    if (!row) continue
    if (ack.status === 'accepted') {
      row.status = 'acked'
    } else {
      row.status = 'failed'
      row.last_error = ack.reason ?? 'rejected'
    }
  }
  return [...byId.values()]
}

function retryAfterCrash(rows: OutboxRow[]): OutboxRow[] {
  return rows.map((r) =>
    r.status === 'sent' || r.status === 'pending'
      ? { ...r, status: 'pending', attempts: r.attempts + 1 }
      : r
  )
}

function capConflicts(
  rows: ConflictRow[],
  cap: number
): { kept: ConflictRow[]; exported: ConflictRow[]; overflow: number } {
  if (rows.length <= cap) return { kept: rows, exported: [], overflow: 0 }
  return {
    kept: rows.slice(rows.length - cap),
    exported: rows.slice(0, rows.length - cap),
    overflow: rows.length - cap
  }
}

const snap = (
  version: number,
  device_id: string,
  op: Op,
  payload: string | null,
  event_id = `${device_id}-${version}`
): Snapshot => ({
  version,
  device_id,
  op,
  payload,
  event_id,
  schema_hash: `hash-${event_id}-${payload}`
})

describe('C2 sync protocol conformance', () => {
  it('tie-break is symmetric regardless of arrival order', () => {
    const a = snap(3, 'dev-a', 'upsert', 'A')
    const b = snap(3, 'dev-b', 'upsert', 'B')
    const ab = resolveConflict(a, b)
    const ba = resolveConflict(b, a)
    expect(ab.winner.device_id).toBe('dev-b')
    expect(ba.winner.device_id).toBe('dev-b')
    expect(compareTuple(a, b)).toBe(-compareTuple(b, a))
    expect(ab.loser?.device_id).toBe('dev-a')
    expect(ba.loser?.device_id).toBe('dev-a')
  })

  it('handles tombstone vs upsert and stale resurrection deterministically', () => {
    const tomb = snap(3, 'dev-b', 'tombstone', null)
    const editSameVersion = snap(3, 'dev-a', 'upsert', 'A')
    expect(resolveConflict(editSameVersion, tomb).winner.op).toBe('tombstone')
    expect(resolveConflict(tomb, editSameVersion).winner.op).toBe('tombstone')
    const staleUpsert = snap(2, 'dev-c', 'upsert', 'resurrect')
    const stale = resolveConflict(tomb, staleUpsert)
    expect(stale.winner.op).toBe('tombstone')
    expect(stale.winner.version).toBe(3)
  })

  it('rejects same event_id with a different schema hash', () => {
    const local = snap(1, 'dev-a', 'upsert', 'A', 'evt-1')
    const conflicting = { ...local, schema_hash: 'different' }
    const result = resolveConflict(local, conflicting)
    expect(result.winner).toBe(local)
    expect(result.quarantine).toBe(conflicting)
  })

  it('partially acknowledges batches without losing unacked events', () => {
    const outbox: OutboxRow[] = [
      { event_id: 'e1', status: 'sent', attempts: 1 },
      { event_id: 'e2', status: 'sent', attempts: 1 },
      { event_id: 'e3', status: 'sent', attempts: 1 }
    ]
    const next = applyBatchAck(outbox, [
      { event_id: 'e1', status: 'accepted' },
      { event_id: 'e2', status: 'rejected', reason: 'invalid schema_hash' }
    ])
    expect(next.find((r) => r.event_id === 'e1')?.status).toBe('acked')
    expect(next.find((r) => r.event_id === 'e2')?.status).toBe('failed')
    expect(next.find((r) => r.event_id === 'e2')?.last_error).toContain('schema_hash')
    expect(next.find((r) => r.event_id === 'e3')?.status).toBe('sent')
  })

  it('retries a crash-before-ack sent event with the same event_id', () => {
    const before: OutboxRow[] = [{ event_id: 'evt-crash', status: 'sent', attempts: 1 }]
    const after = retryAfterCrash(before)
    expect(after).toHaveLength(1)
    expect(after[0].event_id).toBe('evt-crash')
    expect(after[0].status).toBe('pending')
    expect(after[0].attempts).toBe(2)
  })

  it('caps conflicts by exporting the oldest overflow before pruning', () => {
    const rows: ConflictRow[] = Array.from({ length: 7 }, (_, i) => ({
      id: `c${i}`,
      loser: `loser-${i}`
    }))
    const { kept, exported, overflow } = capConflicts(rows, 5)
    expect(kept.map((r) => r.id)).toEqual(['c2', 'c3', 'c4', 'c5', 'c6'])
    expect(exported.map((r) => r.id)).toEqual(['c0', 'c1'])
    expect(overflow).toBe(2)
    expect(exported.length).toBe(overflow)
  })
})
