import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import SyncStatus from '@/components/SyncStatus.vue'
import { useSyncStore } from '@/stores/sync'

describe('C5.5 SyncStatus component', () => {
  it('shows pending, failed, and success states', async () => {
    setActivePinia(createPinia())
    const store = useSyncStore()
    const wrapper = mount(SyncStatus)

    store.updateFromState({ pending: 3, failed: 0, lastSuccessAt: null, lastError: null })
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('data-status')).toBe('pending')
    expect(wrapper.text()).toContain('Sync pending: 3')

    store.updateFromState({ pending: 0, failed: 1, lastError: 'boom' })
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('data-status')).toBe('failed')
    expect(wrapper.text()).toContain('Sync failed: boom')

    store.updateFromState({
      pending: 0,
      failed: 0,
      lastError: null,
      lastSuccessAt: '2026-12-29T18:00:00.000Z'
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('data-status')).toBe('success')
    expect(wrapper.text()).toContain('Last sync: 2026-12-29T18:00:00.000Z')
  })
})
