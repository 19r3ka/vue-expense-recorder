import { computed, reactive } from 'vue'
import { defineStore } from 'pinia'
import { db } from '@/db/dexie'
import { ExpenseSchema, type Expense } from '@/schemas/expense.schema'
import type { ExpenseV4 } from '@/schemas/expense.v4.schema'
import { fromMinor } from '@/utils/money'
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
      const data = await db.expenses.orderBy('date').reverse().toArray()
      state.expenses = data.map(sanitizeExpense)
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

    const validation = ExpenseSchema.safeParse(expenseData)
    if (!validation.success) {
      const error = createValidationError(
        'Validation failed: ' + validation.error.issues[0].message,
        validation.error.issues[0].path.join('.')
      )
      state.error = error
      state.loading = false
      return err(error)
    }

    const expense = validation.data
    try {
      await db.expenses.add(expense)
      state.expenses.unshift(expense)
      return ok(expense)
    } catch (e) {
      const error = createDatabaseError('Failed to save expense', 'write', e)
      state.error = error
      return err(error)
    } finally {
      state.loading = false
    }
  }

  async function updateExpense(expense: Expense): Promise<Result<Expense, AppError>> {
    state.loading = true
    state.error = null

    // Ensure total matches items if items exist
    if (expense.items && expense.items.length > 0) {
      expense.amount = calculateExpenseTotal(expense.items)
    }

    const validation = ExpenseSchema.safeParse(expense)
    if (!validation.success) {
      const error = createValidationError(
        'Validation failed: ' + validation.error.issues[0].message,
        validation.error.issues[0].path.join('.')
      )
      state.error = error
      state.loading = false
      return err(error)
    }

    try {
      await db.expenses.put(expense)
      const index = state.expenses.findIndex((e) => e.id === expense.id)
      if (index !== -1) {
        state.expenses[index] = expense
      } else {
        // Should not happen if updating existing, but good to handle
        state.expenses.unshift(expense)
      }
      return ok(expense)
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
      const expense = state.expenses.find((e) => e.id === id)
      if (expense?.receiptImageId) {
        // Cascade delete: remove associated receipt
        await db.receipts.delete(expense.receiptImageId)
      }

      await db.expenses.delete(id)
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
