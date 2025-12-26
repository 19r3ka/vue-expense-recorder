// analytics.contract.ts

export interface AnalyticsSummary {
  grade: string
  score: number
  burnRate: number
  pace: number
  isOverPace: boolean
  totalSpend: number
  topOverBudgetCategories: CategoryStats[]
}

export interface CategoryStats {
  name: string
  amount: number
  limit: number
  variance: number
}

import type { Expense, Budget } from '@/schemas/expense.schema'

/**
 * Pure math function to calculate the Scrooge Index components.
 * MUST be zero-latency and side-effect free.
 */
export function aggregateMonthlyVitality(
  _expenses: Expense[],
  _budgets: Budget[],
  _referenceDate: Date
): AnalyticsSummary {
  // Implementation details...
  return {} as unknown as AnalyticsSummary
}
