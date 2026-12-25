import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({ exportAll: vi.fn(), importAll: vi.fn() }))
vi.mock('@/utils/exportImport', () => mocks)
import SettingsView from '@/views/SettingsView.vue'

describe('SettingsView export/import', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    ;(
      URL as unknown as { createObjectURL: () => string; revokeObjectURL: () => void }
    ).createObjectURL = () => 'blob:x'
    ;(URL as unknown as { revokeObjectURL: () => void }).revokeObjectURL = () => {}
  })

  it('shows export success and failure messages', async () => {
    mocks.exportAll.mockResolvedValueOnce('{}')
    const w = mount(SettingsView)
    await w.findAll('button')[0].trigger('click')
    await flushPromises()
    expect(w.text()).toContain('Export succeeded')
    mocks.exportAll.mockRejectedValueOnce(new Error('x'))
    await w.findAll('button')[0].trigger('click')
    await flushPromises()
    expect(w.text()).toContain('Export failed')
  })

  it('shows import success and failure messages', async () => {
    mocks.importAll.mockResolvedValueOnce({})
    const w = mount(SettingsView)
    await w.find('textarea').setValue('{}')
    await w.findAll('button')[1].trigger('click')
    await flushPromises()
    expect(w.text()).toContain('Import succeeded')
    mocks.importAll.mockRejectedValueOnce(new Error('x'))
    await w.findAll('button')[1].trigger('click')
    await flushPromises()
    expect(w.text()).toContain('Import failed')
  })
})
