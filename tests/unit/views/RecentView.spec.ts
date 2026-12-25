import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import RecentView from '@/views/RecentView.vue'
const eur = { occurred_on: '2026-01-15', amount_original: 1250, currency: 'EUR', category: 'Food' }
const xof = { occurred_on: '2026-01-15', amount_original: 1000, currency: 'XOF', category: 'Food' }
describe('RecentView', () => {
  it('shows normal, empty, and filtered states', async () => {
    const w = mount(RecentView, { props: { expenses: [xof], initialMonth: '2026-01', rates: [] } })
    expect(w.text()).toContain('Total: 1000')
    expect(w.findAll('.day-group')).toHaveLength(1)
    await w.find('input[type="month"]').setValue('2026-02')
    expect(w.text()).toContain('No expenses this month')
  })
  it('shows missing rate prompt and rate entry flow', async () => {
    const w = mount(RecentView, { props: { expenses: [eur], initialMonth: '2026-01', rates: [] } })
    expect(w.text()).toContain('Add rate')
    await w.find('.missing-rate button').trigger('click')
    expect(w.find('.rate-form').exists()).toBe(true)
    await w.find('input[aria-label="Rate date"]').setValue('2026-01-15')
    await w.find('input[aria-label="Rate value"]').setValue('500000000')
    await w.findAll('.rate-form button')[0].trigger('click')
    expect(w.text()).toContain('Total: 6250')
    expect(w.find('.missing-rate').exists()).toBe(false)
  })
})
