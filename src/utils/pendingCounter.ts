const KEY = 'vue-expense-recorder:pending-export'
const memory = { raw: '0' }
export function getPendingCount(): number {
  const raw =
    typeof localStorage !== 'undefined' && localStorage ? localStorage.getItem(KEY) : memory.raw
  const n = Number(raw ?? '0')
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0
}
export function incrementPending(by = 1): number {
  const next = getPendingCount() + by
  const raw = String(next)
  if (typeof localStorage !== 'undefined' && localStorage) localStorage.setItem(KEY, raw)
  memory.raw = raw
  return next
}
export function resetPending(): void {
  if (typeof localStorage !== 'undefined' && localStorage) localStorage.setItem(KEY, '0')
  memory.raw = '0'
}
export function markExportSuccess(): void {
  resetPending()
}
export function markExportFailure(): void {
  /* preserve count */
}
