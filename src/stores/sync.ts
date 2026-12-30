import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { db } from '@/db/dexie'

export type SyncStatusState = 'idle' | 'pending' | 'failed' | 'success'

export interface SyncStatusSnapshot {
  pending?: number
  failed?: number
  lastSuccessAt?: string | null
  lastError?: string | null
}

export const useSyncStore = defineStore('sync', () => {
  const pending = ref(0)
  const failed = ref(0)
  const lastSuccessAt = ref<string | null>(null)
  const lastError = ref<string | null>(null)

  const status = computed<SyncStatusState>(() => {
    if (lastError.value || failed.value > 0) return 'failed'
    if (pending.value > 0) return 'pending'
    if (lastSuccessAt.value) return 'success'
    return 'idle'
  })

  function updateFromState(state: SyncStatusSnapshot) {
    if (state.pending !== undefined) pending.value = state.pending
    if (state.failed !== undefined) failed.value = state.failed
    if (state.lastSuccessAt !== undefined) lastSuccessAt.value = state.lastSuccessAt
    if (state.lastError !== undefined) lastError.value = state.lastError
  }

  async function refreshFromDb() {
    const rows = await db.outbox.toArray()
    pending.value = rows.filter((r) => r.status === 'pending' || r.status === 'sent').length
    failed.value = rows.filter((r) => r.status === 'failed').length
    const meta = await db.sync_meta.get('last_success_at')
    lastSuccessAt.value = meta?.value ?? null
  }

  return {
    pending,
    failed,
    lastSuccessAt,
    lastError,
    status,
    updateFromState,
    refreshFromDb
  }
})
