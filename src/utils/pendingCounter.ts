import { readLegacyStorage, writeLegacyStorage } from '@/db/migrations/legacyStorageReader'

const KEY = 'vue-expense-recorder:pending-export'
export function getPendingCount(): number {
  const raw = readLegacyStorage(KEY)
  const n = Number(raw ?? '0')
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0
}
export function incrementPending(by = 1): number {
  const next = getPendingCount() + by
  writeLegacyStorage(KEY, String(next))
  return next
}
export function resetPending(): void {
  writeLegacyStorage(KEY, '0')
}
export function markExportSuccess(): void {
  resetPending()
}
export function markExportFailure(): void {
  /* preserve count */
}
