import { computed, reactive } from 'vue'
import { defineStore } from 'pinia'
import { db } from '@/db/dexie'
import { ExpenseSchema, type Expense } from '@/schemas/expense.schema'
import { ExpenseV4Schema, type ExpenseV4 } from '@/schemas/expense.v4.schema'
import { fromMinor } from '@/utils/money'
import { migrateExpenseV3 } from '@/db/migrations/v3ToV4'
import { incrementPending } from '@/utils/pendingCounter'
import {
  createExpenseEvent,
  updateExpenseEvent,
  tombstoneExpenseEvent,
  deleteExpenseRaw,
  deleteExpenseMockIfNeeded
} from '@/db/events'
import type { ReceiptImageMetadata } from '@/schemas/receipt.schema'
import { sanitizeExpense } from '@/utils/sanitizeExpense'
import { ok, err, type Result } from '@/utils/result'
import { createValidationError, createDatabaseError, type AppError } from '@/errors/AppErrors'

interface ExpenseState {
  loading: boolean
  error: AppError | null
  expenses: Expense[]
}

export const useExpensesStore = defineStore('expenses', () => {
  const state = reactive<ExpenseState>({
    loading: false,
    error: null,
    expenses: []
  })

  // Getters
  const expenses = computed(() => state.expenses)
  const isLoading = computed(() => state.loading)
  const lastError = computed(() => state.error)

  // Actions
  async function fetchExpenses(): Promise<Result<Expense[], AppError>> {
    state.loading = true
    state.error = null
    try {
      const data = await db.expenses.orderBy('occurred_on').reverse().toArray()
      const views: Expense[] = []
      for (const raw of data) {
        const v4 = ExpenseV4Schema.safeParse(raw)
        if (v4.success) {
          if (!v4.data.deleted_at) views.push(toView(v4.data))
        } else {
          const migrated = migrateExpenseV3(sanitizeExpense(raw))
          if (!migrated.deleted_at) views.push(toView(migrated))
        }
      }
      state.expenses = views.filter((e) => Boolean(e))
      return ok(state.expenses)
    } catch (e) {
      const error = createDatabaseError('Failed to fetch expenses', 'read', e)
      state.error = error
      return err(error)
    } finally {
      state.loading = false
    }
  }

  async function createExpense(expenseData: unknown): Promise<Result<Expense, AppError>> {
    state.loading = true
    state.error = null

    let record: ExpenseV4 | null = null
    const v4 = ExpenseV4Schema.safeParse(expenseData)
    if (v4.success) {
      record = { ...v4.data, version: 1 }
    } else {
      const legacy = ExpenseSchema.safeParse(expenseData)
      if (legacy.success) {
        record = migrateExpenseV3(legacy.data)
        if (!record.note) record.note = legacy.data.description
        if (legacy.data.location?.label) record.place_label_override = legacy.data.location.label
      }
    }
    if (!record) {
      const error = createValidationError('Validation failed: invalid expense data', 'expense')
      state.error = error
      state.loading = false
      return err(error)
    }
    if (!record.items || record.items.length === 0) {
      const amountMajor = fromMinor(record.amount_original, record.currency)
      record.items = [
        {
          id: crypto.randomUUID(),
          description: record.note ?? 'Expense',
          category: record.category,
          quantity: 1,
          unitPrice: amountMajor,
          total: amountMajor
        }
      ]
    }
    const view = toView(record)
    const inputUserId =
      typeof expenseData === 'object' && expenseData !== null
        ? (expenseData as Record<string, unknown>).userId
        : undefined
    const persisted = {
      ...record,
      userId: typeof inputUserId === 'string' ? inputUserId : 'local',
      description: record.note ?? 'Expense',
      amount: view.amount,
      date: view.date,
      items: record.items ?? [],
      createdAt: record.created_at,
      updatedAt: record.updated_at
    }
    try {
      await createExpenseEvent(persisted as Record<string, unknown>)
      incrementPending()
      state.expenses.unshift(view)
      return ok(view)
    } catch (e) {
      const error = createDatabaseError('Failed to save expense', 'write', e)
      state.error = error
      return err(error)
    } finally {
      state.loading = false
    }
  }

  async function updateExpense(expenseData: Expense): Promise<Result<Expense, AppError>> {
    state.loading = true
    state.error = null

    let record: ExpenseV4 | null = null
    const v4 = ExpenseV4Schema.safeParse(expenseData)
    if (v4.success) {
      record = v4.data
    } else {
      const legacy = ExpenseSchema.safeParse(expenseData)
      if (legacy.success) {
        record = migrateExpenseV3(legacy.data)
        const rawNote = (expenseData as Record<string, unknown>).note
        const existingDesc = state.expenses.find((e) => e.id === record!.id)?.description
        const descChanged = existingDesc !== undefined && legacy.data.description !== existingDesc
        if (!record.note) {
          record.note = descChanged
            ? legacy.data.description
            : typeof rawNote === 'string'
              ? rawNote
              : legacy.data.description
        }
        if (legacy.data.location?.label) record.place_label_override = legacy.data.location.label
      }
    }
    if (!record) {
      const error = createValidationError('Validation failed: invalid expense data', 'expense')
      state.error = error
      state.loading = false
      return err(error)
    }

    const existing = state.expenses.find((e) => e.id === record!.id)
    const existingVersion =
      existing && typeof (existing as unknown as { version?: unknown }).version === 'number'
        ? (existing as unknown as { version: number }).version
        : record.version
    record = {
      ...record,
      version: (existingVersion ?? 1) + 1,
      updated_at: new Date().toISOString()
    }
    const view = toView(record)
    const persisted = {
      ...record,
      userId: 'local',
      description: view.description,
      amount: view.amount,
      date: view.date,
      items: record.items ?? [],
      createdAt: record.created_at,
      updatedAt: record.updated_at
    }

    try {
      await updateExpenseEvent(persisted as Record<string, unknown>)
      const index = state.expenses.findIndex((e) => e.id === record!.id)
      if (index !== -1) {
        state.expenses[index] = view
      } else {
        state.expenses.unshift(view)
      }
      return ok(view)
    } catch (e) {
      const error = createDatabaseError('Failed to update expense', 'write', e)
      state.error = error
      return err(error)
    } finally {
      state.loading = false
    }
  }

  async function deleteExpense(id: string): Promise<Result<void, AppError>> {
    state.loading = true
    state.error = null
    try {
      const existing = state.expenses.find((e) => e.id === id)
      if (!existing) {
        await deleteExpenseRaw(id)
        return ok(undefined)
      }
      let record: ExpenseV4 | null = null
      const v4 = ExpenseV4Schema.safeParse(existing)
      if (v4.success) {
        record = v4.data
      } else {
        const legacy = ExpenseSchema.safeParse(existing)
        if (legacy.success) record = migrateExpenseV3(legacy.data)
      }
      const now = new Date().toISOString()
      const tombstone: ExpenseV4 = record
        ? { ...record, deleted_at: now, updated_at: now, version: record.version + 1 }
        : ({
            ...(existing as unknown as ExpenseV4),
            id,
            deleted_at: now,
            updated_at: now
          } as ExpenseV4)
      await tombstoneExpenseEvent(tombstone as Record<string, unknown>)
      await deleteExpenseMockIfNeeded(id)
      state.expenses = state.expenses.filter((e) => e.id !== id)
      return ok(undefined)
    } catch (e) {
      const error = createDatabaseError('Failed to delete expense', 'delete', e)
      state.error = error
      return err(error)
    } finally {
      state.loading = false
    }
  }

  async function addExpenseItem(
    expenseId: string,
    item: Exclude<Expense['items'], undefined>[number]
  ): Promise<Result<Expense, AppError>> {
    const expense = state.expenses.find((e) => e.id === expenseId)
    if (!expense) {
      return err(createValidationError('Expense not found', 'id'))
    }

    const newItems = [...(expense.items || []), item]
    const updatedExpense = {
      ...expense,
      items: newItems,
      amount: calculateExpenseTotal(newItems),
      updatedAt: new Date().toISOString()
    }

    return updateExpense(updatedExpense)
  }

  async function removeExpenseItem(
    expenseId: string,
    itemId: string
  ): Promise<Result<Expense, AppError>> {
    const expense = state.expenses.find((e) => e.id === expenseId)
    if (!expense) {
      return err(createValidationError('Expense not found', 'id'))
    }

    const newItems = (expense.items || []).filter((i) => i.id !== itemId)
    const updatedExpense = {
      ...expense,
      items: newItems,
      amount: calculateExpenseTotal(newItems),
      updatedAt: new Date().toISOString()
    }

    return updateExpense(updatedExpense)
  }

  async function uploadReceipt(
    blob: Blob,
    metadata: ReceiptImageMetadata
  ): Promise<Result<void, AppError>> {
    try {
      await db.receipts.add({ ...metadata, blob })
      return ok(undefined)
    } catch (e) {
      return err(createDatabaseError('Failed to save receipt image', 'write', e))
    }
  }

  async function deleteReceipt(receiptId: string): Promise<Result<void, AppError>> {
    try {
      await db.receipts.delete(receiptId)
      return ok(undefined)
    } catch (e) {
      return err(createDatabaseError('Failed to delete receipt image', 'delete', e))
    }
  }

  return {
    expenses,
    isLoading,
    lastError,
    fetchExpenses,
    createExpense,
    updateExpense,
    deleteExpense,
    addExpenseItem,
    removeExpenseItem,
    uploadReceipt,
    deleteReceipt
  }
})

export function toView(expense: ExpenseV4): Expense & ExpenseV4 {
  const amount = fromMinor(expense.amount_original, expense.currency)
  const legacyLocation = expense.location
    ? {
        latitude: expense.location.lat,
        longitude: expense.location.lng,
        label: expense.place_label_override ?? undefined
      }
    : undefined
  return {
    ...expense,
    userId: 'local',
    description: expense.note ?? 'Expense',
    amount,
    date: `${expense.occurred_on}T00:00:00.000Z`,
    items: expense.items ?? [],
    location: legacyLocation,
    createdAt: expense.created_at,
    updatedAt: expense.updated_at
  } as unknown as Expense & ExpenseV4
}

// Helper for calculating total from items
export function calculateExpenseTotal(items: Expense['items']): number {
  if (!items || items.length === 0) return 0
  return items.reduce((sum, item) => {
    const total = Number(item.total)
    return sum + (Number.isFinite(total) ? total : 0)
  }, 0)
}
