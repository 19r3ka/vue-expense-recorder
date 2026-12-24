import { computed, reactive } from 'vue'
import { defineStore } from 'pinia'
import { db } from '@/db/dexie'
import {
  ExpenseSchema,
  type Expense,
  CategorySchema,
  type Category
} from '@/schemas/expense.schema'
import type { ReceiptImageMetadata } from '@/schemas/receipt.schema'
import { DEFAULT_CATEGORY } from '@/data/categories'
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

  // Helper to map invalid data to fallback
  const sanitizeExpense = (data: unknown): Expense => {
    const result = ExpenseSchema.safeParse(data)
    if (result.success) {
      return result.data
    }

    // Attempt to recover if it's just a category/currency issue
    if (typeof data === 'object' && data !== null) {
      const partial = data as Record<string, unknown>
      const amount = typeof partial.amount === 'number' ? partial.amount : 0
      const description =
        (typeof partial.description === 'string' ? partial.description : '') || 'Legacy Expense'
      const category = CategorySchema.safeParse(partial.category).success
        ? partial.category
        : DEFAULT_CATEGORY

      // Backfill items for legacy data
      let items = [] as Expense['items']
      if (Array.isArray(partial.items) && partial.items.length > 0) {
        // rough validation/cast could happen here, but we rely on Schema for strictness.
        // If schema failed, items might be invalid. We try to keep them if they look ok, or regenerate.
        // For now, if schema failed, we might want to regenerate items from total if items were the cause?
        // Simplest migration: If items missing or invalid, create 1 item from total.
        items = partial.items as Expense['items']
      }

      if (!items || items.length === 0) {
        items = [
          {
            id: crypto.randomUUID(),
            description: description,
            category: (CategorySchema.safeParse(category).success
              ? category
              : DEFAULT_CATEGORY) as Category,
            quantity: 1,
            unitPrice: amount,
            total: amount
          }
        ]
      }

      return {
        ...partial,
        id: (typeof partial.id === 'string' ? partial.id : '') || crypto.randomUUID(),
        userId: (typeof partial.userId === 'string' ? partial.userId : '') || 'system',
        description,
        amount,
        currency:
          typeof partial.currency === 'string' && partial.currency.length === 3
            ? partial.currency.toUpperCase()
            : 'USD',
        category,
        date: (typeof partial.date === 'string' ? partial.date : '') || new Date().toISOString(),
        items,
        receiptImageId:
          typeof partial.receiptImageId === 'string' ? partial.receiptImageId : undefined,
        createdAt:
          (typeof partial.createdAt === 'string' ? partial.createdAt : '') ||
          new Date().toISOString(),
        updatedAt:
          (typeof partial.updatedAt === 'string' ? partial.updatedAt : '') ||
          new Date().toISOString()
      } as Expense
    }

    throw new Error('Unrecoverable expense data')
  }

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

// Helper for calculating total from items
export function calculateExpenseTotal(items: Expense['items']): number {
  if (!items || items.length === 0) return 0
  return items.reduce((sum, item) => {
    const total = Number(item.total)
    return sum + (Number.isFinite(total) ? total : 0)
  }, 0)
}
