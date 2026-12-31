import { db } from '@/db/dexie'
import { getDeviceId } from '@/db/events'

export async function saveDeviceSyncToken(token: string): Promise<void> {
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
