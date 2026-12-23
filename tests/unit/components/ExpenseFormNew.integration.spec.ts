import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import ExpenseFormNew from '@/components/ExpenseFormNew.vue'
import LedgerEntry from '@/components/ledger/LedgerEntry.vue'
import en from '@/locales/en.json'

const mocks = vi.hoisted(() => ({
  addExpense: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() }
}))

vi.mock('vue-sonner', () => ({ toast: mocks.toast }))

vi.mock('@/db/dexie', () => ({
  db: {
    expenses: {
      add: mocks.addExpense,
      orderBy: vi.fn(),
      delete: vi.fn(),
      put: vi.fn()
    },
    receipts: {
      add: vi.fn(),
      get: vi.fn(),
      delete: vi.fn()
    },
    drafts: {
      orderBy: vi.fn(),
      add: vi.fn(),
      update: vi.fn(),
      delete: vi.fn()
    }
  }
}))

const i18n = createI18n({
  legacy: false,
  locale: 'en',
  messages: { en }
})

describe('ExpenseFormNew + real expenses store integration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mocks.addExpense.mockResolvedValue('exp-1')
  })

  it('adds a new expense through the form, ledger item, schema and store', async () => {
    const wrapper = mount(ExpenseFormNew, {
      global: {
        plugins: [i18n, createPinia()],
        stubs: { LocationPickerModal: true }
      }
    })

    // Add a line item and fill it in.
    const addItemButton = wrapper.findAll('button').find((b) => b.text().includes('Add Item'))
    expect(addItemButton).toBeTruthy()
    await addItemButton!.trigger('click')
    await nextTick()

    const ledger = wrapper.findComponent(LedgerEntry)
    expect(ledger.props('modelValue')).toHaveLength(1)

    await wrapper.find('input[placeholder="Item name"]').setValue('Lunch')
    const itemTotal = ledger.find('input[type="number"]')
    await itemTotal.setValue(25)
    await itemTotal.trigger('input')
    await nextTick()

    await wrapper.find('#description').setValue('Lunch with team')
    await nextTick()

    expect((wrapper.find('#amount').element as HTMLInputElement).value).toBe('25')

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mocks.addExpense).toHaveBeenCalledTimes(1)
    const saved = mocks.addExpense.mock.calls[0][0]
    expect(saved).toMatchObject({
      description: 'Lunch with team',
      amount: 25,
      currency: 'XOF',
      category: 'Other',
      userId: 'user-1'
    })
    expect(saved.items).toHaveLength(1)
    expect(saved.items[0]).toMatchObject({
      description: 'Lunch',
      category: 'Other',
      quantity: 1,
      unitPrice: 25,
      total: 25
    })
    expect(saved.items[0].id).toMatch(/^[0-9a-f-]{36}$/)
    expect(mocks.toast.error).not.toHaveBeenCalled()
    expect(mocks.toast.success).toHaveBeenCalledWith('Expense saved successfully')
    expect(wrapper.emitted('expense-saved')).toHaveLength(1)
  })
})
