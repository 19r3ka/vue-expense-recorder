import { computed, reactive } from 'vue'
import { defineStore } from 'pinia'
import { db } from '@/db/dexie'
import { ok, err, type Result } from '@/utils/result'
import { createDatabaseError, createValidationError, type AppError } from '@/errors/AppErrors'
import type { ExpenseV4 } from '@/schemas/expense.v4.schema'
import { toMinor } from '@/utils/money'
import type { DraftReceipt, ReceiptImageMetadata } from '@/schemas/receipt.schema'

interface DraftsState {
  loading: boolean
  error: AppError | null
  drafts: DraftReceipt[]
}

export function draftToExpenseV4(
  draft: DraftReceipt,
  id: string = crypto.randomUUID(),
  nowIso: string = new Date().toISOString()
): ExpenseV4 {
  const ocr = draft.ocrData
  const currency = (ocr?.currency ?? 'XOF').toUpperCase()
  const amount = ocr?.amount ?? 0
  const rawDate = ocr?.date ?? ocr?.datetime ?? nowIso
  const occurred_on = rawDate.slice(0, 10)
  const lineItems = ocr?.items ?? ocr?.lineItems ?? []
  const items = lineItems.length
    ? lineItems.map((item) => ({
        id: crypto.randomUUID(),
        description: item.description,
        category: 'Other' as const,
        quantity: item.quantity ?? 1,
        unitPrice: item.unitPrice ?? item.totalPrice,
        total: item.totalPrice
      }))
    : undefined
  return {
    id,
    version: 1,
    created_at: nowIso,
    updated_at: nowIso,
    deleted_at: null,
    occurred_on,
    amount_original: toMinor(amount, currency),
    currency,
    category: 'Other',
    category_source: 'ocr',
    place_id: null,
    place_label_override: null,
    location: null,
    note: ocr?.merchant ?? null,
    ...(items ? { items } : {})
  }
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

  async function confirmDraft(draftId: string): Promise<Result<ExpenseV4, AppError>> {
    const draft = state.drafts.find((d) => d.id === draftId)
    if (!draft) return err(createValidationError('Draft not found', 'id'))
    const record = draftToExpenseV4(draft)
    try {
      await db.expenses.add(record as never)
      await db.drafts.delete(draftId)
      state.drafts = state.drafts.filter((d) => d.id !== draftId)
      return ok(record)
    } catch (e) {
      return err(createDatabaseError('Failed to confirm draft', 'write', e))
    }
  }

  return {
    drafts,
    isLoading,
    fetchDrafts,
    saveDraft,
    updateDraftStatus,
    deleteDraft,
    confirmDraft
  }
})
