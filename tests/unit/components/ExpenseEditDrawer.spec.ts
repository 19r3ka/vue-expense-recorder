import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import ExpenseEditDrawer from '@/components/ledger/ExpenseEditDrawer.vue'
import en from '@/locales/en.json'
import type { Expense } from '@/schemas/expense.schema'

vi.mock('@/db/dexie', () => ({
  db: {
    receipts: { get: vi.fn() },
    drafts: { delete: vi.fn() },
    expenses: { put: vi.fn(), delete: vi.fn(), add: vi.fn() }
  }
}))

const i18n = createI18n({
  legacy: false,
  locale: 'en',
  messages: { en }
})

const expense: Expense = {
  id: 'exp-1',
  userId: 'user-1',
  description: 'Monthly rent',
  amount: 25,
  currency: 'XOF',
  category: 'Housing',
  date: '2026-12-23T10:00:00.000Z',
  items: [
    {
      id: 'item-1',
      description: 'Rent',
      category: 'Housing',
      quantity: 1,
      unitPrice: 25,
      total: 25
    }
  ],
  createdAt: '2026-12-23T10:00:00.000Z',
  updatedAt: '2026-12-23T10:00:00.000Z'
}

describe('ExpenseEditDrawer', () => {
  beforeAll(() => {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  })

  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('opens with the edit drawer and exposes Save Changes and Delete actions', async () => {
    const wrapper = mount(ExpenseEditDrawer, {
      props: { expense, open: true },
      attachTo: document.body,
      global: {
        plugins: [i18n, createPinia()],
        stubs: {
          LocationPickerModal: true,
          OCRStatusIndicator: true,
          CameraCapture: true
        }
      }
    })
    await flushPromises()
    await nextTick()

    expect(document.body.textContent).toContain('Edit Expense')
    expect(document.body.textContent).toContain('Save Changes')
    const deleteButton = Array.from(document.body.querySelectorAll('button')).find(
      (button) => button.textContent?.trim() === 'Delete'
    )
    expect(deleteButton).toBeTruthy()

    deleteButton!.click()
    await flushPromises()
    await nextTick()
    expect(document.body.textContent).toContain('Confirm Deletion')
    wrapper.unmount()
  })
})
