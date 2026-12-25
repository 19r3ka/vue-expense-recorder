import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import BudgetView from '@/views/BudgetView.vue'
describe('BudgetView', () => {
  it('shows threshold status and progress', () => {
    const w = mount(BudgetView, {
      props: {
        budgets: [
          { id: '1', name: 'Global', limit: 100, spent: 50 },
          { id: '2', name: 'Food', limit: 100, spent: 85 },
          { id: '3', name: 'Rent', limit: 100, spent: 120 }
        ]
      }
    })
    expect(w.findAll('.budget-row').map((r) => r.attributes('data-status'))).toEqual([
      'ok',
      'warn',
      'over'
    ])
    expect(w.findAll('progress')).toHaveLength(3)
  })
})
