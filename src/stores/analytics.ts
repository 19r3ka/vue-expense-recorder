import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useExpensesStore } from '@/stores/expenses'
import { useBudgetsStore } from '@/stores/budgets'
import { startOfMonth, endOfMonth, isWithinInterval, subMonths } from 'date-fns'
import { calculateScroogeIndex, calculateBurnStats } from '@/utils/math/analytics'
import type { Expense, Category } from '@/schemas/expense.schema'

export const useAnalyticsStore = defineStore('analytics', () => {
  const expenseStore = useExpensesStore()
  const budgetStore = useBudgetsStore()

  const selectedPeriod = ref<'current' | 'previous'>('current')

  // Helper to filter and calculate for a given date
  const getSummaryForMonth = (date: Date) => {
    const start = startOfMonth(date)
    const end = endOfMonth(date)
    const monthExpenses = expenseStore.expenses.filter((e) =>
      isWithinInterval(new Date(e.date), { start, end })
    )

    const scrooge = calculateScroogeIndex(monthExpenses, budgetStore.budgets, date)
    const burn = calculateBurnStats(monthExpenses, budgetStore.budgets, date)
    const totalSpend = monthExpenses.reduce((sum, e) => sum + e.amount, 0)

    return {
      ...scrooge,
      ...burn,
      totalSpend,
      expenses: monthExpenses
    }
  }

  const currentMonthSummary = computed(() => getSummaryForMonth(new Date()))
  const previousMonthSummary = computed(() => getSummaryForMonth(subMonths(new Date(), 1)))

  const activeSummary = computed(() =>
    selectedPeriod.value === 'current' ? currentMonthSummary.value : previousMonthSummary.value
  )

  const categoryDistribution = computed(() => {
    const expenses = activeSummary.value.expenses
    const distribution: Record<string, number> = {}

    expenses.forEach((e) => {
      distribution[e.category] = (distribution[e.category] || 0) + e.amount
    })

    const total = activeSummary.value.totalSpend
    return Object.entries(distribution)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: total > 0 ? (amount / total) * 100 : 0
      }))
      .sort((a, b) => b.amount - a.amount)
  })

  function simulateExpense(amount: number, category: Category) {
    const currentExpenses = currentMonthSummary.value.expenses
    const simulatedExpenses: Expense[] = [
      ...currentExpenses,
      {
        id: 'simulated',
        amount,
        category,
        date: new Date().toISOString(),
        items: [],
        description: 'Simulated purchase',
        currency: 'USD',
        userId: 'simulated',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      } as Expense
    ]

    const baseResult = calculateScroogeIndex(currentExpenses, budgetStore.budgets)
    const projectedResult = calculateScroogeIndex(simulatedExpenses, budgetStore.budgets)

    return {
      baseGrade: baseResult.grade,
      projectedGrade: projectedResult.grade,
      gradeDelta: projectedResult.score - baseResult.score
    }
  }

  return {
    selectedPeriod,
    currentMonthSummary,
    previousMonthSummary,
    activeSummary,
    categoryDistribution,
    simulateExpense
  }
})
