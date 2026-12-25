export function shouldCaptureGps(occurredAtIso: string, nowIso: string): boolean {
  const occurred = Date.parse(occurredAtIso)
  const now = Date.parse(nowIso)
  if (!Number.isFinite(occurred) || !Number.isFinite(now)) return false
  const diff = now - occurred
  return diff >= 0 && diff < 5 * 60 * 1000
}
