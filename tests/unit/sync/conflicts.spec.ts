import { describe, expect, it } from 'vitest'
import { resolveConflict, type ConflictSnapshot } from '@/sync/conflicts'

const snap = (
  version: number,
  device_id: string,
  op: 'upsert' | 'tombstone',
  payload: string | null,
  event_id = `${device_id}-${version}`,
  schema_hash = `hash-${event_id}-${payload}`
): ConflictSnapshot => ({
  event_id,
  device_id,
  entity_version: version,
  op,
  payload: payload === null ? null : { value: payload },
  schema_hash
})

describe('C5.1 conflict resolver (protocol table)', () => {
  it('concurrent edit, different devices: higher device wins symmetrically, loser archived', () => {
    const a = snap(3, 'dev-a', 'upsert', 'A')
    const b = snap(3, 'dev-b', 'upsert', 'B')
    const ab = resolveConflict(a, b)
    const ba = resolveConflict(b, a)
    expect(ab.action).toBe('apply')
    expect(ba.action).toBe('ignore')
    expect(ab.winner.device_id).toBe('dev-b')
    expect(ba.winner.device_id).toBe('dev-b')
    expect(ab.loser?.device_id).toBe('dev-a')
    expect(ba.loser?.device_id).toBe('dev-a')
    expect(ab.archiveLoser).toBe(true)
    expect(ba.archiveLoser).toBe(true)
  })

  it('same device same version different payload quarantines incoming', () => {
    const local = snap(3, 'dev-a', 'upsert', 'A')
    const incoming = snap(3, 'dev-a', 'upsert', 'B', 'different-event')
    const result = resolveConflict(local, incoming)
    expect(result.action).toBe('quarantine')
    expect(result.quarantine).toBe(true)
    expect(result.archiveLoser).toBe(true)
  })

  it('higher version applies; stale lower version ignores without archive', () => {
    const local = snap(2, 'dev-a', 'upsert', 'A')
    const newer = snap(3, 'dev-b', 'upsert', 'B')
    expect(resolveConflict(local, newer)).toMatchObject({
      action: 'apply',
      applyIncoming: true,
      archiveLoser: false
    })
    const stale = snap(1, 'dev-b', 'upsert', 'old')
    expect(resolveConflict(local, stale)).toMatchObject({
      action: 'ignore',
      applyIncoming: false,
      archiveLoser: false,
      reason: 'stale'
    })
  })

  it('delete vs edit and edit vs delete are deterministic with loser archive', () => {
    const tomb = snap(3, 'dev-b', 'tombstone', null)
    const edit = snap(3, 'dev-a', 'upsert', 'A')
    const deleteWins = resolveConflict(edit, tomb)
    expect(deleteWins.applyIncoming).toBe(true)
    expect(deleteWins.winner.op).toBe('tombstone')
    expect(deleteWins.archiveLoser).toBe(true)
    expect(deleteWins.loser?.op).toBe('upsert')

    const editWins = resolveConflict(tomb, snap(3, 'dev-c', 'upsert', 'C'))
    expect(editWins.applyIncoming).toBe(true)
    expect(editWins.winner.op).toBe('upsert')
    expect(editWins.archiveLoser).toBe(true)
    expect(editWins.loser?.op).toBe('tombstone')
  })

  it('stale resurrect attempt and newer remote tombstone follow LWW rules', () => {
    const tombLocal = snap(3, 'dev-b', 'tombstone', null)
    const staleResurrect = snap(2, 'dev-a', 'upsert', 'resurrect')
    const stale = resolveConflict(tombLocal, staleResurrect)
    expect(stale.action).toBe('ignore')
    expect(stale.winner.op).toBe('tombstone')
    expect(stale.archiveLoser).toBe(false)

    const liveLocal = snap(2, 'dev-a', 'upsert', 'live')
    const newerTomb = snap(3, 'dev-b', 'tombstone', null)
    const newer = resolveConflict(liveLocal, newerTomb)
    expect(newer.action).toBe('apply')
    expect(newer.winner.op).toBe('tombstone')
    expect(newer.archiveLoser).toBe(false)
  })

  it('duplicate event_id + same hash is no-op; same event_id different hash quarantines', () => {
    const local = snap(1, 'dev-a', 'upsert', 'A', 'evt-1')
    const duplicate = resolveConflict(local, { ...local })
    expect(duplicate.action).toBe('duplicate')
    expect(duplicate.duplicate).toBe(true)
    expect(duplicate.archiveLoser).toBe(false)

    const conflict = resolveConflict(local, { ...local, schema_hash: 'different' })
    expect(conflict.action).toBe('quarantine')
    expect(conflict.quarantine).toBe(true)
    expect(conflict.reason).toBe('idempotency_conflict')
    expect(conflict.archiveLoser).toBe(true)
  })
})
