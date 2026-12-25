import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import EntryRow from '@/components/batch/EntryRow.vue'
describe('EntryRow', () => {
  it('parses amount once into v4-compatible data', async () => {
    const w = mount(EntryRow, { props: { date: '2026-01-15' } })
    await w.find('input[aria-label="Amount"]').setValue('12.50')
    await w.find('input[aria-label="Currency"]').setValue('EUR')
    const food = w.findAll('.chips button').find((b) => b.text() === 'Food')!
    await food.trigger('click')
    await w.find('.add-row').trigger('click')
    expect(w.emitted('save')![0][0]).toMatchObject({
      amount_original: 1250,
      currency: 'EUR',
      category: 'Food',
      occurred_on: '2026-01-15'
    })
  })
  it('rejects invalid amount', async () => {
    const w = mount(EntryRow, { props: { date: '2026-01-15' } })
    await w.find('input[aria-label="Amount"]').setValue('abc')
    await w.find('.add-row').trigger('click')
    expect(w.emitted('save')).toBeUndefined()
    expect(w.find('.error').exists()).toBe(true)
  })

  it('applies suggestion only on tap', async () => {
    const w = mount(EntryRow, { props: { date: '2026-01-15', suggestion: 'Food' } })
    expect(w.find('.suggestion-chip').exists()).toBe(true)
    await w.find('.suggestion-chip').trigger('click')
    await w.find('input[aria-label="Amount"]').setValue('5')
    await w.find('.add-row').trigger('click')
    expect(w.emitted('save')![0][0]).toMatchObject({ category: 'Food' })
  })
})
