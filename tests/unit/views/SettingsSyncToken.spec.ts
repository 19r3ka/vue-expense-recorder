import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  rows: [] as Array<{ id: string; created_at: string; sync_token?: string }>,
  put: vi.fn(async (row: { id: string; created_at: string; sync_token?: string }) => {
    const index = mocks.rows.findIndex((r) => r.id === row.id)
    if (index === -1) mocks.rows.push(row)
    else mocks.rows[index] = row
  })
}))

vi.mock('@/utils/exportImport', () => ({ exportAll: vi.fn(), importAll: vi.fn() }))
vi.mock('@/db/dexie', () => ({
  db: {
    device: {
      toArray: vi.fn(async () => [...mocks.rows]),
      put: mocks.put
    }
  }
}))

import SettingsView from '@/views/SettingsView.vue'

function findButton(wrapper: ReturnType<typeof mount>, label: string) {
  return wrapper.findAll('button').find((b) => b.text().trim() === label)!
}

describe('Settings sync token entry', () => {
  const token = 'secret-phone-token-123'

  beforeEach(() => {
    vi.clearAllMocks()
    mocks.rows = [{ id: 'device-1', created_at: '2026-12-29T00:00:00.000Z' }]
  })

  it('saves token into the existing device record and never renders it', async () => {
    const wrapper = mount(SettingsView)
    await wrapper.find('input[type="password"]').setValue(token)
    await findButton(wrapper, 'Save').trigger('click')
    await flushPromises()

    expect(mocks.put).toHaveBeenCalledWith({
      id: 'device-1',
      created_at: '2026-12-29T00:00:00.000Z',
      sync_token: token
    })
    expect(mocks.rows[0].sync_token).toBe(token)
    expect(wrapper.text()).toContain('saved')
    expect(wrapper.text()).not.toContain(token)
    expect(wrapper.html()).not.toContain(token)
  })

  it('clears token from the device record', async () => {
    mocks.rows = [{ id: 'device-1', created_at: '2026-12-29T00:00:00.000Z', sync_token: token }]
    const wrapper = mount(SettingsView)
    await findButton(wrapper, 'Clear').trigger('click')
    await flushPromises()

    expect(mocks.rows[0]).toEqual({
      id: 'device-1',
      created_at: '2026-12-29T00:00:00.000Z'
    })
    expect(wrapper.text()).toContain('cleared')
    expect(wrapper.text()).not.toContain(token)
  })

  it('rejects empty input', async () => {
    const wrapper = mount(SettingsView)
    await wrapper.find('input[type="password"]').setValue('   ')
    await findButton(wrapper, 'Save').trigger('click')
    await flushPromises()

    expect(mocks.put).not.toHaveBeenCalled()
    expect(wrapper.text()).not.toContain('saved')
  })
})
