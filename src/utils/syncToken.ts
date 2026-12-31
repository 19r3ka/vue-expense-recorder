import { db } from '@/db/dexie'
import { getDeviceId } from '@/db/events'

export const SYNC_TOKEN_ERROR = 'Token must be 64 hex characters'

export function normalizeSyncToken(value: string): string {
  return value.replace(/[\s\u200B-\u200D\uFEFF]/g, '')
}

export function isValidSyncToken(value: string): boolean {
  return /^[0-9a-f]{64}$/.test(value)
}

export async function saveDeviceSyncToken(rawToken: string): Promise<void> {
  const token = normalizeSyncToken(rawToken)
  if (!isValidSyncToken(token)) {
    throw new Error(SYNC_TOKEN_ERROR)
  }
  const id = await getDeviceId()
  const rows = await db.device.toArray()
  const existing = rows.find((row) => row.id === id)
  await db.device.put({
    id,
    created_at: existing?.created_at ?? new Date().toISOString(),
    sync_token: token
  })
}

export async function clearDeviceSyncToken(): Promise<void> {
  const id = await getDeviceId()
  const rows = await db.device.toArray()
  const existing = rows.find((row) => row.id === id)
  if (!existing) return
  const { sync_token: _syncToken, ...rest } = existing
  await db.device.put(rest)
}
