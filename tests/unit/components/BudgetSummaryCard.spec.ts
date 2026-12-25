import { describe, expect, it, vi } from 'vitest'
vi.mock('@/composables/formatting/useFormattingProvider', () => ({
  useFormatting: () => ({ formatCurrency: (v: number) => String(v) })
}))
import { mount } from '@vue/test-utils'
import BudgetSummaryCard from '@/components/dashboard/BudgetSummaryCard.vue'
const mountCard = (remaining: number, cap = 100) =>
  mount(BudgetSummaryCard, { props: { remaining, cap, currency: 'XOF', healthScore: 'A' } })
describe('BudgetSummaryCard status', () => {
  it('covers all statuses and empty budget', () => {
    expect(mountCard(21).attributes('data-status')).toBe('ok')
    expect(mountCard(20).attributes('data-status')).toBe('warn')
    expect(mountCard(0).attributes('data-status')).toBe('over')
    expect(mountCard(0, 0).attributes('data-status')).toBe('invalid')
  })
})
