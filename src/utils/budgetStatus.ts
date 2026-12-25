export type BudgetStatus = 'ok' | 'warn' | 'over' | 'invalid'
export function budgetStatus(budgetMinor: number, spentMinor: number): BudgetStatus {
  if (budgetMinor <= 0) return 'invalid'
  const ratio = spentMinor / budgetMinor
  if (ratio >= 1) return 'over'
  if (ratio >= 0.8) return 'warn'
  return 'ok'
}
