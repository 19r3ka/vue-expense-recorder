import { describe, expect, it } from 'vitest'
import { monthTotals } from '@/utils/monthTotals'
import { expenseBaseAmount } from '@/utils/math/scroogeAggregator'
import { groupByDay } from '@/utils/groupByDay'
import { mount } from '@vue/test-utils'
import RecentView from '@/views/RecentView.vue'
import type { ExpenseV4 } from '@/schemas/expense.v4.schema'
const base: ExpenseV4 = {
  id: '11111111-1111-4111-8111-111111111111',
  version: 1,
  created_at: '2026-01-15T00:00:00.000Z',
  updated_at: '2026-01-15T00:00:00.000Z',
  deleted_at: null,
  occurred_on: '2026-01-15',
  amount_original: 1000,
  currency: 'XOF',
  category: 'Food',
  category_source: 'manual',
  place_id: null,
  place_label_override: null,
  location: null,
  note: null
}
const deleted = {
  ...base,
  id: '22222222-2222-4222-8222-222222222222',
  deleted_at: '2026-01-16T00:00:00.000Z',
  amount_original: 9999
}
describe('tombstone guard', () => {
  it('excludes deleted expenses from lists, totals, analytics, recent view', () => {
    const live = [base, deleted]
    expect(monthTotals(live, '2026-01', [])).toBe(1000)
    expect(expenseBaseAmount(base)).toBe(1000)
    expect(expenseBaseAmount(deleted)).toBe(0)
    expect(groupByDay([base]).flatMap((g) => g.items)).toHaveLength(1)
    const w = mount(RecentView, {
      props: { expenses: live as never, initialMonth: '2026-01', rates: [] }
    })
    expect(w.text()).not.toContain('9999')
    expect(w.text()).toContain('Total: 1000')
  })
})
