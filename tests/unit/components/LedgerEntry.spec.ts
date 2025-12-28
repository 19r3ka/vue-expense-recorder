import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import LedgerEntry from '@/components/ledger/LedgerEntry.vue'
import { createI18n } from 'vue-i18n'
import type { ExpenseItem } from '@/schemas/expense.schema'

// Mock i18n
const i18n = createI18n({
  legacy: false,
  locale: 'en',
  messages: {
    en: {
      categories: { other: 'Other', food: 'Food' }
    }
  }
})

describe('LedgerEntry.vue', () => {
  it('renders correctly with initial items', () => {
    const items = [
      { id: '1', description: 'Test', category: 'Other', quantity: 1, unitPrice: 10, total: 10 }
    ] as unknown as ExpenseItem[]
    const wrapper = mount(LedgerEntry, {
      props: {
        modelValue: items
      },
      global: {
        plugins: [i18n],
        stubs: {
          // Stub lucide icons and headless ui to avoid issues
          Combobox: true,
          ComboboxInput: true,
          ComboboxButton: true,
          ComboboxOptions: true,
          ComboboxOption: true,
          TransitionRoot: true
        }
      }
    })

    expect(wrapper.text()).toContain('Itemized Breakdown')
    expect(wrapper.find('input').element.value).toBe('Test')
  })

  it('adds a new item when clicking Add Item', async () => {
    const wrapper = mount(LedgerEntry, {
      props: { modelValue: [] },
      global: { plugins: [i18n], stubs: { Combobox: true, TransitionRoot: true } }
    })

    await wrapper.find('button:has(.lucide-plus)').trigger('click')

    // Check if update:modelValue was emitted
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted![0][0] as ExpenseItem[]
    expect(payload).toHaveLength(1)
  })

  it('removes an item when clicking remove', async () => {
    const items = [
      { id: '1', description: 'Test', category: 'Other', quantity: 1, unitPrice: 10, total: 10 }
    ] as unknown as ExpenseItem[]
    const wrapper = mount(LedgerEntry, {
      props: { modelValue: items },
      global: { plugins: [i18n], stubs: { Combobox: true, TransitionRoot: true } }
    })

    await wrapper.find('button:has(.lucide-trash-2)').trigger('click')
    const emitted = wrapper.emitted('update:modelValue')
    const payload = emitted![0][0] as ExpenseItem[]
    expect(payload).toHaveLength(0)
  })

  it('updates unitPrice when total changes', async () => {
    const items = [
      { id: '1', description: 'Test', category: 'Other', quantity: 1, unitPrice: 10, total: 10 }
    ] as unknown as ExpenseItem[]
    const wrapper = mount(LedgerEntry, {
      props: { modelValue: items },
      global: { plugins: [i18n], stubs: { Combobox: true, TransitionRoot: true } }
    })

    const totalInput = wrapper.find('input[type="number"]')
    await totalInput.setValue(20)
    await totalInput.trigger('input')

    const emitted = wrapper.emitted('update:modelValue')
    const lastEmitted = emitted![emitted!.length - 1][0] as ExpenseItem[]
    expect(lastEmitted[0].total).toBe(20)
    expect(lastEmitted[0].unitPrice).toBe(20)
  })

  it('predicts category on description blur', async () => {
    const items = [
      { id: '1', description: 'uber', category: 'Other', quantity: 1, unitPrice: 10, total: 10 }
    ] as unknown as ExpenseItem[]
    const wrapper = mount(LedgerEntry, {
      props: { modelValue: items },
      global: { plugins: [i18n], stubs: { Combobox: true, TransitionRoot: true } }
    })

    const descInput = wrapper.find('input[placeholder="Item name"]')
    await descInput.trigger('blur')

    const emitted = wrapper.emitted('update:modelValue')
    const lastEmitted = emitted![emitted!.length - 1][0] as ExpenseItem[]
    expect(lastEmitted[0].category).toBe('Transportation')
  })
})
