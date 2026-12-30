export type SyncEntityType = 'expense' | 'place' | 'rate'
export type SyncOp = 'upsert' | 'tombstone'
export type OutboxStatus = 'pending' | 'sent' | 'acked' | 'failed'

export interface SyncEvent {
  event_id: string
  device_id: string
  entity_type: SyncEntityType
  entity_id: string
  entity_version: number
  op: SyncOp
  payload: Record<string, unknown> | null
  schema_version: 5
  schema_hash: string
  created_at: string
  seq?: number
}

export interface OutboxRow extends SyncEvent {
  status: OutboxStatus
  attempts: number
  last_error: string | null
}

export interface ConflictRow {
  id: string
  entity_type: SyncEntityType
  entity_id: string
  loser_payload: Record<string, unknown>
  winner_version: number
  winner_device_id: string
  archived_at: string
}

export interface DeviceRow {
  id: string
  created_at: string
  sync_token?: string
}

export interface SyncMetaRow {
  key: string
  value: string
}

export interface SettingRow {
  key: string
  value: string
}
