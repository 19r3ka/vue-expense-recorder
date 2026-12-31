import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  rows: [] as Array<{ id: string; created_at: string; sync_token?: string }>,
  put: vi.fn(),
  add: vi.fn()
}))

vi.mock('@/utils/exportImport', () => ({ exportAll: vi.fn(), importAll: vi.fn() }))
vi.mock('@/db/dexie', () => ({
  db: {
    device: {
      toArray: vi.fn(async () => [...mocks.rows]),
      put: mocks.put,
      add: mocks.add
    }
  }
}))

import SettingsView from '@/views/SettingsView.vue'

function findButton(wrapper: ReturnType<typeof mount>, label: string) {
  return wrapper.findAll('button').find((b) => b.text().trim() === label)!
}

describe('Settings sync token entry', () => {
  const token = '0123456789abcdef'.repeat(4)

  beforeEach(() => {
    vi.clearAllMocks()
    mocks.rows = [{ id: 'device-1', created_at: '2026-12-29T00:00:00.000Z' }]
    mocks.add.mockImplementation(async (row: { id: string; created_at: string }) => {
      mocks.rows.push(row)
    })
    mocks.put.mockImplementation(
      async (row: { id: string; created_at: string; sync_token?: string }) => {
        const index = mocks.rows.findIndex((r) => r.id === row.id)
        if (index === -1) mocks.rows.push(row)
        else mocks.rows[index] = row
      }
    )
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
    expect(wrapper.text()).toContain('Saved')
    expect(wrapper.text()).not.toContain(token)
    expect(wrapper.html()).not.toContain(token)
  })

  it('creates the device row with sync_token in a fresh database', async () => {
    mocks.rows = []
    const wrapper = mount(SettingsView)
    await wrapper.find('input[type="password"]').setValue(token)
    await findButton(wrapper, 'Save').trigger('click')
    await flushPromises()

    expect(mocks.rows).toHaveLength(1)
    expect(mocks.rows[0].id).toBeTruthy()
    expect(mocks.rows[0].created_at).toBeTruthy()
    expect(mocks.rows[0].sync_token).toBe(token)
    expect(wrapper.text()).toContain('Saved')
    expect(wrapper.text()).not.toContain(token)
  })

  it('shows the error message and not Saved when the write fails', async () => {
    mocks.put.mockRejectedValueOnce(new Error('database write failed'))
    const wrapper = mount(SettingsView)
    await wrapper.find('input[type="password"]').setValue(token)
    await findButton(wrapper, 'Save').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('database write failed')
    expect(wrapper.text()).not.toContain('Saved')
    expect(wrapper.text()).not.toContain(token)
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
    expect(wrapper.text()).toContain('Cleared')
    expect(wrapper.text()).not.toContain(token)
  })

  it('rejects empty input', async () => {
    const wrapper = mount(SettingsView)
    await wrapper.find('input[type="password"]').setValue('   ')
    await findButton(wrapper, 'Save').trigger('click')
    await flushPromises()

    expect(mocks.put).not.toHaveBeenCalled()
    expect(wrapper.text()).not.toContain('Saved')
  })

  it('rejects a 65-character token without writing or showing Saved', async () => {
    const wrapper = mount(SettingsView)
    await wrapper.find('input[type="password"]').setValue(`${token}a`)
    await findButton(wrapper, 'Save').trigger('click')
    await flushPromises()

    expect(mocks.put).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Token must be 64 hex characters')
    expect(wrapper.text()).not.toContain('Saved')
  })

  it('strips embedded whitespace and zero-width chars before saving', async () => {
    const noisy = `${token.slice(0, 16)} \u200B\uFEFF ${token.slice(16)}`
    const wrapper = mount(SettingsView)
    await wrapper.find('input[type="password"]').setValue(noisy)
    await findButton(wrapper, 'Save').trigger('click')
    await flushPromises()

    expect(mocks.rows[0].sync_token).toBe(token)
    expect(wrapper.text()).toContain('Saved')
    expect(wrapper.text()).not.toContain(noisy)
  })

  it('rejects non-hex 64-character input without writing', async () => {
    const wrapper = mount(SettingsView)
    await wrapper.find('input[type="password"]').setValue('A'.repeat(64))
    await findButton(wrapper, 'Save').trigger('click')
    await flushPromises()

    expect(mocks.put).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Token must be 64 hex characters')
    expect(wrapper.text()).not.toContain('Saved')
  })
})
