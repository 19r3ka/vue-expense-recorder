import { computed, reactive } from 'vue'
import { defineStore } from 'pinia'
import { db } from '@/db/dexie'
import { ExpenseSchema, type Expense, CategorySchema } from '@/schemas/expense.schema'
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
      return {
        ...partial,
        // Fallback category if invalid
        category: CategorySchema.safeParse(partial.category).success ? partial.category : 'Other',
        // Ensure required fields exist or provide defaults for migration
        id: (typeof partial.id === 'string' ? partial.id : '') || crypto.randomUUID(),
        userId: (typeof partial.userId === 'string' ? partial.userId : '') || 'system',
        description:
          (typeof partial.description === 'string' ? partial.description : '') || 'Legacy Expense',
        amount: typeof partial.amount === 'number' ? partial.amount : 0,
        currency:
          typeof partial.currency === 'string' && partial.currency.length === 3
            ? partial.currency.toUpperCase()
            : 'USD',
        date: (typeof partial.date === 'string' ? partial.date : '') || new Date().toISOString(),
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

  return {
    expenses,
    isLoading,
    lastError,
    fetchExpenses,
    createExpense,
    updateExpense,
    addExpenseItem,
    removeExpenseItem
  }
})

// Helper for calculating total from items
export function calculateExpenseTotal(items: Expense['items']): number {
  if (!items || items.length === 0) return 0
  return items.reduce((sum, item) => sum + item.total, 0)
}
