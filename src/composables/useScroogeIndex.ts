import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useExpensesStore } from '@/stores/expenses'
import { useBudgetsStore } from '@/stores/budgets'
import { categoryDetails, Category } from '@/data/categories'
import { startOfMonth, endOfMonth, isWithinInterval, getDaysInMonth, getDate } from 'date-fns'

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

  const totalSpend = computed(() =>
    currentMonthExpenses.value.reduce((sum, e) => sum + e.amount, 0)
  )

  // 1. Velocity Factor (40%)
  const velocityScore = computed(() => {
    const globalBudget = budgets.value.find((b) => b.categoryId === null)
    if (!globalBudget || globalBudget.limit <= 0) return 100 // No budget = perfect score? Or 0? Assuming 100 (innocent until proven guilty)

    const totalDays = getDaysInMonth(now)
    const currentDay = getDate(now)
    const pace = currentDay / totalDays
    const burn = totalSpend.value / globalBudget.limit

    if (burn <= pace) return 100
    // Decay: 100 * (Pace / Burn)
    // Example: Day 15/30 (0.5). Spend 75% (0.75). Score = 100 * (0.5/0.75) = 66.6
    return Math.min(100, Math.max(0, 100 * (pace / burn)))
  })

  // 2. Discipline Factor (40%)
  const disciplineScore = computed(() => {
    const globalBudget = budgets.value.find((b) => b.categoryId === null)
    if (!globalBudget) return 100

    // Group spend by category
    const spendByCategory: Record<string, number> = {}
    currentMonthExpenses.value.forEach((e) => {
      const cat = e.category
      spendByCategory[cat] = (spendByCategory[cat] || 0) + e.amount
    })

    let totalOverspend = 0

    // Check category budgets first
    // If no category budget, do we imply 0? No, usually implies part of global.
    // Discipline is about sticking to *defined* limits.
    // Spec says: "Calculate variance for every category... Overspending on Dining Out is worse..."
    // This implies Category Budgets MUST exist for this factor to work effectively.
    // If no category budget defined, we skip it (overspend 0).

    budgets.value.forEach((b) => {
      if (b.categoryId) {
        // It's a category budget
        const spend = spendByCategory[b.categoryId] || 0
        const over = Math.max(0, spend - b.limit)
        totalOverspend += over
      }
    })

    // Penalty Calculation
    // Research.md: Score = 100 - (PenaltyRatio * 150), where Ratio = Over / TotalBudget
    const penaltyRatio = totalOverspend / globalBudget.limit
    const score = 100 - penaltyRatio * 150
    return Math.min(100, Math.max(0, score))
  })

  // 3. Quality Factor (20%)
  const qualityScore = computed(() => {
    if (totalSpend.value === 0) return 100

    let essentialSpend = 0
    currentMonthExpenses.value.forEach((e) => {
      // Check main category type
      // Note: For granular, should we check items?
      // Spec says "Ratio = Essential Items Cost / Total Spend"
      // "Essential items (Rent, Utilities...) boost score"
      // If expense has items, use items. Else use expense category.

      if (e.items && e.items.length > 0) {
        e.items.forEach((item) => {
          const catInfo = categoryDetails[item.category as Category]
          if (catInfo && catInfo.type === 'ESSENTIAL') {
            essentialSpend += item.total
          }
        })
      } else {
        const catInfo = categoryDetails[e.category as Category]
        if (catInfo && catInfo.type === 'ESSENTIAL') {
          essentialSpend += e.amount
        }
      }
    })

    const ratio = essentialSpend / totalSpend.value
    return Math.min(100, Math.max(0, ratio * 100))
  })

  // Total Score (Weighted)
  const scroogeIndex = computed(() => {
    return velocityScore.value * 0.4 + disciplineScore.value * 0.4 + qualityScore.value * 0.2
  })

  const grade = computed(() => {
    const s = scroogeIndex.value
    if (s >= 97) return 'A+'
    if (s >= 93) return 'A'
    if (s >= 90) return 'A-'
    if (s >= 87) return 'B+'
    if (s >= 83) return 'B'
    if (s >= 80) return 'B-'
    if (s >= 77) return 'C+'
    if (s >= 73) return 'C'
    if (s >= 70) return 'C-'
    if (s >= 60) return 'D'
    return 'F'
  })

  return {
    scroogeIndex,
    grade,
    velocityScore,
    disciplineScore,
    qualityScore,
    totalSpend
  }
}
