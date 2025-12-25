import { defineStore } from 'pinia'
import { ref } from 'vue'
import { db } from '@/db/dexie'
import { BudgetSchema, type Budget } from '@/schemas/expense.schema'
import { createDatabaseError, type AppError } from '@/errors/AppErrors'

export const useBudgetsStore = defineStore('budgets', () => {
  const budgets = ref<Budget[]>([])
  const loading = ref(false)
  const error = ref<AppError | null>(null)

  async function fetchBudgets() {
    loading.value = true
    try {
      budgets.value = await db.budgets.toArray()
    } catch (e) {
      error.value = createDatabaseError('Failed to fetch budgets', 'read', e)
    } finally {
      loading.value = false
    }
  }

  async function saveBudget(budget: Budget) {
    loading.value = true
    try {
      // Validate
      const parsed = BudgetSchema.parse(budget)
      await db.budgets.put(parsed)
      // Optimistic update or refetch
      const index = budgets.value.findIndex((b) => b.id === parsed.id)
      if (index !== -1) budgets.value[index] = parsed
      else budgets.value.push(parsed)
    } catch (e) {
      error.value = createDatabaseError('Failed to save budget', 'write', e)
      throw e
    } finally {
      loading.value = false
    }
  }

  // Helper to get global or category budget
  function getBudgetFor(categoryId: string | null) {
    return budgets.value.find((b) => b.categoryId === categoryId)
  }

  return { budgets, loading, error, fetchBudgets, saveBudget, getBudgetFor }
})
