import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useExpensesStore } from '@/stores/expenses'
import { useBudgetsStore } from '@/stores/budgets'
import { startOfMonth, endOfMonth, isWithinInterval } from 'date-fns'
import { calculateScroogeIndex } from '@/utils/math/analytics'

export function useScroogeIndex() {
  const expenseStore = useExpensesStore()
  const budgetStore = useBudgetsStore()
  const { expenses } = storeToRefs(expenseStore)
  const { budgets } = storeToRefs(budgetStore)

  const now = new Date()
  const currentMonthStart = startOfMonth(now)
  const currentMonthEnd = endOfMonth(now)

  // Filter current month expenses
  const currentMonthExpenses = computed(() => {
    return expenses.value.filter((e) =>
      isWithinInterval(new Date(e.date), { start: currentMonthStart, end: currentMonthEnd })
    )
  })

  const results = computed(() =>
    calculateScroogeIndex(currentMonthExpenses.value, budgets.value, now)
  )

  return {
    scroogeIndex: computed(() => results.value.score),
    grade: computed(() => results.value.grade),
    velocityScore: computed(() => results.value.velocityScore),
    disciplineScore: computed(() => results.value.disciplineScore),
    qualityScore: computed(() => results.value.qualityScore),
    totalSpend: computed(() => currentMonthExpenses.value.reduce((sum, e) => sum + e.amount, 0))
  }
}
