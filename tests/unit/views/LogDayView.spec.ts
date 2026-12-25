import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import LogDayView from '@/views/LogDayView.vue'
import router from '@/router'
describe('LogDayView', () => {
  it('defaults date to today, accepts multiple rows, and route resolves', async () => {
    setActivePinia(createPinia())
    const w = mount(LogDayView)
    expect((w.find('input[type="date"]').element as HTMLInputElement).value).toMatch(
      /^\d{4}-\d{2}-\d{2}$/
    )
    expect(w.find('.save-batch').exists()).toBe(true)
    expect(router.resolve('/log-day').name).toBe('log-day')
    await w.find('.entry-row .add-row').trigger('click')
    await w.find('input[aria-label="Amount"]').setValue('10')
    await w.find('.entry-row .add-row').trigger('click')
    expect(w.text()).toContain('Pending rows: 1')
  })
})
