// Migration-only reader for legacy localStorage settings/state.
// All localStorage access in src is centralized here for the v4 -> v5 migration.
type LegacyStorage = Pick<Storage, 'getItem' | 'setItem'>

const memory = new Map<string, string>()

function legacyStorage(): LegacyStorage | null {
  try {
    const ls = (globalThis as { localStorage?: Storage }).localStorage
    return ls ?? null
  } catch {
    return null
  }
}

export function readLegacyStorage(key: string): string | null {
  const storage = legacyStorage()
  if (storage) {
    try {
      return storage.getItem(key)
    } catch {
      // fall through to memory
    }
  }
  return memory.get(key) ?? null
}

export function writeLegacyStorage(key: string, value: string): void {
  memory.set(key, value)
  const storage = legacyStorage()
  if (storage) {
    try {
      storage.setItem(key, value)
    } catch {
      // ignore unavailable storage
    }
  }
}

export interface LegacySettings {
  isFirstRun: string | null
  defaultCurrency: string | null
  lastKnownLocation: string | null
}

export function readLegacySettings(): LegacySettings {
  return {
    isFirstRun: readLegacyStorage('isFirstRun'),
    defaultCurrency: readLegacyStorage('defaultCurrency'),
    lastKnownLocation: readLegacyStorage('lastKnownLocation')
  }
}
