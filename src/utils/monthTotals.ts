import { toBase } from '@/utils/fx'
import type { ExpenseV4, RateV4 } from '@/schemas/expense.v4.schema'
export function monthTotals(expenses: ExpenseV4[], month: string, rates: RateV4[]): number {
  return expenses
    .filter((e) => !e.deleted_at && e.occurred_on.startsWith(month))
    .reduce((sum, e) => sum + toBase(e.amount_original, e.currency, e.occurred_on, rates), 0)
}
