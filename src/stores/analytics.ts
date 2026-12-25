import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useExpensesStore } from '@/stores/expenses'
import { useBudgetsStore } from '@/stores/budgets'
import { startOfMonth, endOfMonth, isWithinInterval, subMonths } from 'date-fns'
import { aggregateMonthlyVitality, calculateScroogeIndex } from '@/utils/math/scroogeAggregator'
import type { Expense, Category } from '@/schemas/expense.schema'
import { expenseBaseAmount } from '@/utils/math/scroogeAggregator'

export const useAnalyticsStore = defineStore('analytics', () => {
  const expenseStore = useExpensesStore()
  const budgetStore = useBudgetsStore()

  const selectedPeriod = ref<'current' | 'previous'>('current')

  const currentMonthSummary = computed(() => {
    const now = new Date()
    const start = startOfMonth(now)
    const end = endOfMonth(now)
    const expenses = expenseStore.expenses.filter((e) =>
      isWithinInterval(new Date(e.date), { start, end })
    )
    return {
      ...aggregateMonthlyVitality(expenses, budgetStore.budgets, now),
      expenses
    }
  })

  const previousMonthSummary = computed(() => {
    const lastMonth = subMonths(new Date(), 1)
    const start = startOfMonth(lastMonth)
    const end = endOfMonth(lastMonth)
    const expenses = expenseStore.expenses.filter((e) =>
      isWithinInterval(new Date(e.date), { start, end })
    )
    return {
      ...aggregateMonthlyVitality(expenses, budgetStore.budgets, lastMonth),
      expenses
    }
  })

  const activeSummary = computed(() => {
    return selectedPeriod.value === 'current'
      ? currentMonthSummary.value
      : previousMonthSummary.value
  })

  const categoryDistribution = computed(() => {
    const now = new Date()
    const referenceDate = selectedPeriod.value === 'current' ? now : subMonths(now, 1)
    const start = startOfMonth(referenceDate)
    const end = endOfMonth(referenceDate)

    const expenses = expenseStore.expenses.filter((e) =>
      isWithinInterval(new Date(e.date), { start, end })
    )

    const spendByCategory: Record<string, number> = {}
    expenses.forEach((e) => {
      spendByCategory[e.category] = (spendByCategory[e.category] || 0) + expenseBaseAmount(e)
    })

    const sorted = Object.entries(spendByCategory)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)

    if (sorted.length <= 5) return sorted

    const top5 = sorted.slice(0, 5)
    const otherAmount = sorted.slice(5).reduce((sum, item) => sum + item.amount, 0)

    return [...top5, { name: 'Other', amount: otherAmount }]
  })

  function simulateImpulse(amount: number, category: Category | 'All') {
    const now = new Date()
    const start = startOfMonth(now)
    const end = endOfMonth(now)
    const currentMonthExpenses = expenseStore.expenses.filter((e) =>
      isWithinInterval(new Date(e.date), { start, end })
    )

    const simulatedExpenses: Expense[] = [
      ...currentMonthExpenses,
      {
        id: 'simulated',
        amount,
        category: category === 'All' ? 'Other' : category,
        date: now.toISOString(),
        items: [],
        description: 'Simulated Purchase',
        currency: 'USD',
        userId: 'simulated',
        createdAt: now.toISOString(),
        updatedAt: now.toISOString()
      } as Expense
    ]

    const originalIndex = calculateScroogeIndex(currentMonthExpenses, budgetStore.budgets, now)
    const projectedIndex = calculateScroogeIndex(simulatedExpenses, budgetStore.budgets, now)

    return {
      originalGrade: originalIndex.grade,
      projectedGrade: projectedIndex.grade,
      delta: projectedIndex.score - originalIndex.score
    }
  }

  return {
    selectedPeriod,
    currentMonthSummary,
    previousMonthSummary,
    activeSummary,
    categoryDistribution,
    simulateImpulse
  }
})
