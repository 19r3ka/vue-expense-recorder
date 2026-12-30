import type { SyncEvent, SyncOp } from '@/db/syncTypes'

export interface ConflictSnapshot {
  event_id: string
  device_id: string
  entity_version: number
  op: SyncOp
  payload: Record<string, unknown> | null
  schema_hash: string
  created_at?: string
}

export interface ConflictResolution {
  action: 'apply' | 'ignore' | 'duplicate' | 'quarantine'
  winner: ConflictSnapshot
  loser: ConflictSnapshot | null
  applyIncoming: boolean
  duplicate: boolean
  quarantine: boolean
  archiveLoser: boolean
  reason?: string
}

export function toConflictSnapshot(event: SyncEvent): ConflictSnapshot {
  return {
    event_id: event.event_id,
    device_id: event.device_id,
    entity_version: event.entity_version,
    op: event.op,
    payload: event.payload,
    schema_hash: event.schema_hash,
    created_at: event.created_at
  }
}

export function compareSyncTuple(a: ConflictSnapshot, b: ConflictSnapshot): number {
  if (a.entity_version !== b.entity_version) return a.entity_version - b.entity_version
  if (a.device_id === b.device_id) return 0
  return a.device_id < b.device_id ? -1 : 1
}

export function resolveConflict(
  local: ConflictSnapshot | null | undefined,
  incoming: ConflictSnapshot
): ConflictResolution {
  if (!local) {
    return {
      action: 'apply',
      winner: incoming,
      loser: null,
      applyIncoming: true,
      duplicate: false,
      quarantine: false,
      archiveLoser: false
    }
  }

  if (local.event_id === incoming.event_id) {
    if (local.schema_hash === incoming.schema_hash) {
      return {
        action: 'duplicate',
        winner: local,
        loser: null,
        applyIncoming: false,
        duplicate: true,
        quarantine: false,
        archiveLoser: false
      }
    }
    return {
      action: 'quarantine',
      winner: local,
      loser: incoming,
      applyIncoming: false,
      duplicate: false,
      quarantine: true,
      archiveLoser: true,
      reason: 'idempotency_conflict'
    }
  }

  const tuple = compareSyncTuple(incoming, local)
  if (tuple < 0) {
    const competing = incoming.entity_version === local.entity_version
    return {
      action: 'ignore',
      winner: local,
      loser: incoming,
      applyIncoming: false,
      duplicate: false,
      quarantine: false,
      archiveLoser: competing,
      reason: competing ? undefined : 'stale'
    }
  }

  if (tuple === 0) {
    const sameContent =
      incoming.op === local.op &&
      incoming.schema_hash === local.schema_hash &&
      JSON.stringify(incoming.payload) === JSON.stringify(local.payload)
    if (sameContent) {
      return {
        action: 'duplicate',
        winner: local,
        loser: null,
        applyIncoming: false,
        duplicate: true,
        quarantine: false,
        archiveLoser: false
      }
    }
    return {
      action: 'quarantine',
      winner: local,
      loser: incoming,
      applyIncoming: false,
      duplicate: false,
      quarantine: true,
      archiveLoser: true,
      reason: 'same_version_same_device_conflict'
    }
  }

  // Incoming wins. Competing same-version edits archive the local loser; newer versions supersede normally.
  const competing = incoming.entity_version === local.entity_version
  return {
    action: 'apply',
    winner: incoming,
    loser: local,
    applyIncoming: true,
    duplicate: false,
    quarantine: false,
    archiveLoser: competing
  }
}
