import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import ExpenseFormNew from '@/components/ExpenseFormNew.vue'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import type { ExpenseItem } from '@/schemas/expense.schema'

// Mock dependencies
vi.mock('vue-sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn()
  }
}))

vi.mock('@/stores/expenses', () => ({
  useExpensesStore: () => ({
    isLoading: false,
    createExpense: vi.fn().mockResolvedValue({ success: true }),
    uploadReceipt: vi.fn().mockResolvedValue({ success: true })
  }),
  calculateExpenseTotal: (items: ExpenseItem[]) => items.reduce((sum, i) => sum + i.total, 0)
}))

vi.mock('@/stores/drafts', () => ({
  useDraftsStore: () => ({
    fetchDrafts: vi.fn()
  })
}))

vi.mock('@/composables/useAutoCategorization', () => ({
  useAutoCategorization: () => ({
    deriveMainCategory: vi.fn().mockReturnValue('Food'),
    predictCategory: vi.fn().mockReturnValue('Food')
  })
}))

vi.mock('@/composables/useOCR', () => ({
  useOCR: () => ({
    scanImage: vi.fn(),
    isScanning: false,
    progress: 0,
    status: 'idle'
  })
}))

vi.mock('@/db/dexie', () => ({
  db: {
    receipts: { get: vi.fn() },
    drafts: { delete: vi.fn() }
  }
}))

// Mock i18n
const i18n = createI18n({
  legacy: false,
  locale: 'en',
  messages: {
    en: {
      expenseForm: {
        location: 'Location',
        description: 'Description',
        amount: 'Amount',
        currency: 'Currency',
        category: 'Category',
        date: 'Date',
        save: 'Save'
      },
      categories: { food: 'Food', other: 'Other' }
    }
  }
})

describe('ExpenseFormNew.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('does not overwrite manually entered amount when items change', async () => {
    const wrapper = mount(ExpenseFormNew, {
      global: {
        plugins: [i18n],
        stubs: {
          LedgerEntry: true,
          LocationPickerModal: true,
          CameraCapture: true,
          OCRStatusIndicator: true
          // We need to NOT stub UI components if we want to find by ID easily or use setValue
          // or we can stub them but ensure they render the underlying input
        }
      }
    })

    const amountInput = wrapper.find('#amount')
    await amountInput.setValue(100)

    const ledgerEntry = wrapper.findComponent({ name: 'LedgerEntry' })
    await ledgerEntry.vm.$emit('update:modelValue', [
      { id: '1', description: 'Item 1', total: 50, category: 'Food' }
    ])

    expect((wrapper.find('#amount').element as HTMLInputElement).value).toBe('100')
  })

  it('overwrites amount if it is 0 when items change', async () => {
    const wrapper = mount(ExpenseFormNew, {
      global: {
        plugins: [i18n],
        stubs: {
          LedgerEntry: true,
          LocationPickerModal: true,
          CameraCapture: true,
          OCRStatusIndicator: true
        }
      }
    })

    const ledgerEntry = wrapper.findComponent({ name: 'LedgerEntry' })
    await ledgerEntry.vm.$emit('update:modelValue', [
      { id: '1', description: 'Item 1', total: 50, category: 'Food' }
    ])

    expect((wrapper.find('#amount').element as HTMLInputElement).value).toBe('50')
  })

  it('does not overwrite description on auto-generate if already set', async () => {
    const wrapper = mount(ExpenseFormNew, {
      global: {
        plugins: [i18n],
        stubs: {
          LedgerEntry: true,
          LocationPickerModal: true,
          CameraCapture: true,
          OCRStatusIndicator: true
        }
      }
    })

    await wrapper.find('#description').setValue('Existing Description')

    const ledgerEntry = wrapper.findComponent({ name: 'LedgerEntry' })
    await ledgerEntry.vm.$emit('update:modelValue', [
      { id: '1', description: 'Item 1', total: 50, category: 'Food' }
    ])

    const generateBtn = wrapper.find('button[title*="Auto-generate"]')
    await generateBtn.trigger('click')

    expect((wrapper.find('#description').element as HTMLInputElement).value).toBe(
      'Existing Description'
    )
  })
})
