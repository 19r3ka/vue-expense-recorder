import { computed, reactive } from 'vue'
import { defineStore } from 'pinia'
import { db } from '@/db/dexie'
import { ok, err, type Result } from '@/utils/result'
import { createDatabaseError, type AppError } from '@/errors/AppErrors'
import type { DraftReceipt, ReceiptImageMetadata } from '@/schemas/receipt.schema'

interface DraftsState {
  loading: boolean
  error: AppError | null
  drafts: DraftReceipt[]
}

export const useDraftsStore = defineStore('drafts', () => {
  const state = reactive<DraftsState>({
    loading: false,
    error: null,
    drafts: []
  })

  const drafts = computed(() => state.drafts)
  const isLoading = computed(() => state.loading)

  async function fetchDrafts() {
    state.loading = true
    try {
      state.drafts = await db.drafts.orderBy('createdAt').reverse().toArray()
      return ok(state.drafts)
    } catch (e) {
      const error = createDatabaseError('Failed to fetch drafts', 'read', e)
      state.error = error
      return err(error)
    } finally {
      state.loading = false
    }
  }

  async function saveDraft(
    blob: Blob,
    metadata: ReceiptImageMetadata
  ): Promise<Result<DraftReceipt, AppError>> {
    state.loading = true
    try {
      // 1. Save the receipt image
      await db.receipts.add({ ...metadata, blob })

      // 2. Create the draft entry
      const draft: DraftReceipt = {
        id: crypto.randomUUID(),
        receiptImageId: metadata.id,
        status: 'scanning', // Initial status
        createdAt: new Date().toISOString()
      }

      await db.drafts.add(draft)
      state.drafts.unshift(draft)
      return ok(draft)
    } catch (e) {
      const error = createDatabaseError('Failed to save draft', 'write', e)
      state.error = error
      return err(error)
    } finally {
      state.loading = false
    }
  }

  async function updateDraftStatus(
    id: string,
    status: DraftReceipt['status'],
    ocrData?: DraftReceipt['ocrData']
  ) {
    try {
      await db.drafts.update(id, { status, ocrData })
      const index = state.drafts.findIndex((d) => d.id === id)
      if (index !== -1) {
        state.drafts[index].status = status
        if (ocrData) state.drafts[index].ocrData = ocrData
      }
      return ok(undefined)
    } catch (e) {
      return err(createDatabaseError('Failed to update draft status', 'write', e))
    }
  }

  async function deleteDraft(id: string) {
    try {
      const draft = state.drafts.find((d) => d.id === id)
      if (draft) {
        // Cascade delete the associated image
        await db.receipts.delete(draft.receiptImageId)
      }
      await db.drafts.delete(id)
      state.drafts = state.drafts.filter((d) => d.id !== id)
      return ok(undefined)
    } catch (e) {
      return err(createDatabaseError('Failed to delete draft', 'delete', e))
    }
  }

  return {
    drafts,
    isLoading,
    fetchDrafts,
    saveDraft,
    updateDraftStatus,
    deleteDraft
  }
})
