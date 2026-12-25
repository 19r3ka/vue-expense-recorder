import { computed, reactive } from 'vue'
import { defineStore } from 'pinia'
import { db } from '@/db/dexie'
import { ok, err, type Result } from '@/utils/result'
import { createDatabaseError, createValidationError, type AppError } from '@/errors/AppErrors'
import type { ExpenseV4 } from '@/schemas/expense.v4.schema'
import { toMinor } from '@/utils/money'
import type { DraftReceipt, ReceiptImageMetadata } from '@/schemas/receipt.schema'

export interface BatchRow {
  amount_original: number
  currency: string
  category: string
  occurred_on: string
  note: string | null
  place_id: string | null
  place_label_override: string | null
  location: { lat: number; lng: number } | null
  occurred_at?: string
  items?: ExpenseV4['items']
}

const BATCH_KEY = 'vue-expense-recorder:batch-rows'

export function normalizeLocalDate(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const memoryBatch = { raw: '' as string }

export function loadBatchRows(): BatchRow[] {
  try {
    const raw =
      typeof localStorage !== 'undefined' && localStorage
        ? localStorage.getItem(BATCH_KEY)
        : memoryBatch.raw
    return raw ? (JSON.parse(raw) as BatchRow[]) : []
  } catch {
    return []
  }
}

export function saveBatchRows(rows: BatchRow[]): void {
  const raw = JSON.stringify(rows)
  try {
    if (typeof localStorage !== 'undefined' && localStorage) localStorage.setItem(BATCH_KEY, raw)
    else memoryBatch.raw = raw
  } catch {
    memoryBatch.raw = raw
  }
}

export function prefillBatchRowFromOcr(
  ocr: DraftReceipt['ocrData'],
  fallbackDate = normalizeLocalDate()
): BatchRow {
  const currency = (ocr?.currency ?? 'XOF').toUpperCase()
  const amount = ocr?.amount ?? 0
  const rawDate = ocr?.datetime ?? ocr?.date ?? fallbackDate
  return {
    amount_original: toMinor(amount, currency),
    currency,
    category: 'Other',
    occurred_on: rawDate.slice(0, 10),
    note: ocr?.merchant ?? null,
    place_id: null,
    place_label_override: null,
    location: null
  }
}

interface DraftsState {
  loading: boolean
  error: AppError | null
  drafts: DraftReceipt[]
  batchRows: BatchRow[]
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

import { shouldCaptureGps } from '@/utils/gpsWindow'
import { incrementPending } from '@/utils/pendingCounter'

export async function saveBatch(
  rows: BatchRow[],
  date: string,
  nowIso: string = new Date().toISOString()
): Promise<ExpenseV4[]> {
  const records: ExpenseV4[] = rows.map((row) => {
    const occurredAt = row.occurred_at ?? `${date}T00:00:00.000Z`
    const eligible = shouldCaptureGps(occurredAt, nowIso)
    return {
      id: crypto.randomUUID(),
      version: 1,
      created_at: nowIso,
      updated_at: nowIso,
      deleted_at: null,
      occurred_on: date,
      amount_original: row.amount_original,
      currency: row.currency,
      category: row.category as ExpenseV4['category'],
      category_source: 'manual',
      place_id: row.place_id,
      place_label_override: row.place_label_override,
      location: eligible ? row.location : null,
      note: row.note,
      ...(row.items ? { items: row.items } : {})
    }
  })
  await db.transaction('rw', db.expenses, async () => {
    for (const record of records) await db.expenses.add(record as never)
  })
  incrementPending(records.length)
  return records
}

export const useDraftsStore = defineStore('drafts', () => {
  const state = reactive<DraftsState>({
    loading: false,
    error: null,
    drafts: [],
    batchRows: loadBatchRows()
  })

  const drafts = computed(() => state.drafts)
  const batchRows = computed(() => state.batchRows)
  const isLoading = computed(() => state.loading)

  function addBatchRow(row: BatchRow) {
    state.batchRows = [...state.batchRows, row]
    saveBatchRows(state.batchRows)
  }
  function addOcrBatchRow(ocr: DraftReceipt['ocrData'], fallbackDate?: string) {
    addBatchRow(prefillBatchRowFromOcr(ocr, fallbackDate))
  }
  function clearBatchRows() {
    state.batchRows = []
    saveBatchRows([])
  }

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
    batchRows,
    addBatchRow,
    addOcrBatchRow,
    clearBatchRows,
    isLoading,
    fetchDrafts,
    saveDraft,
    updateDraftStatus,
    deleteDraft,
    confirmDraft
  }
})
