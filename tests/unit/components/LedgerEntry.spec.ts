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

  it('adds an item with default category, quantity, unit price and total', async () => {
    const wrapper = mount(LedgerEntry, {
      props: { modelValue: [] },
      global: { plugins: [i18n], stubs: { Combobox: true, TransitionRoot: true } }
    })

    await wrapper.find('button:has(.lucide-plus)').trigger('click')

    const emitted = wrapper.emitted('update:modelValue')
    const payload = emitted![0][0] as ExpenseItem[]
    expect(payload[0]).toMatchObject({
      description: '',
      category: 'Other',
      quantity: 1,
      unitPrice: 0,
      total: 0
    })
    expect(payload[0].id).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('derives unitPrice from total using quantity', async () => {
    const items = [
      { id: '1', description: 'Test', category: 'Other', quantity: 2, unitPrice: 5, total: 10 }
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
    expect(lastEmitted[0].unitPrice).toBe(10)
  })

  it('shows the total footer and updates it when items change', async () => {
    const items = [
      { id: '1', description: 'A', category: 'Other', quantity: 1, unitPrice: 10, total: 10 },
      { id: '2', description: 'B', category: 'Other', quantity: 1, unitPrice: 5.5, total: 5.5 }
    ] as unknown as ExpenseItem[]
    const wrapper = mount(LedgerEntry, {
      props: { modelValue: items },
      global: { plugins: [i18n], stubs: { Combobox: true, TransitionRoot: true } }
    })

    expect(wrapper.text()).toContain('Total:')
    expect(wrapper.text()).toContain('15.50')

    const totalInputs = wrapper.findAll('input[type="number"]')
    await totalInputs[1].setValue(7)
    await totalInputs[1].trigger('input')
    expect(wrapper.text()).toContain('17.00')
  })

  it('handles a cleared total without crashing and treats empty as zero', async () => {
    const items = [
      { id: '1', description: 'Test', category: 'Other', quantity: 1, unitPrice: 10, total: 10 }
    ] as unknown as ExpenseItem[]
    const wrapper = mount(LedgerEntry, {
      props: { modelValue: items },
      global: { plugins: [i18n], stubs: { Combobox: true, TransitionRoot: true } }
    })

    const totalInput = wrapper.find('input[type="number"]')
    await totalInput.setValue('')
    await totalInput.trigger('input')

    expect(wrapper.text()).toContain('0.00')
    const emitted = wrapper.emitted('update:modelValue')
    const lastEmitted = emitted![emitted!.length - 1][0] as ExpenseItem[]
    expect(lastEmitted[0].total).toBe(0)
    expect(lastEmitted[0].unitPrice).toBe(0)
  })

  it('does not overwrite a non-Other category on description blur', async () => {
    const items = [
      { id: '1', description: 'uber', category: 'Food', quantity: 1, unitPrice: 10, total: 10 }
    ] as unknown as ExpenseItem[]
    const wrapper = mount(LedgerEntry, {
      props: { modelValue: items },
      global: { plugins: [i18n], stubs: { Combobox: true, TransitionRoot: true } }
    })

    await wrapper.find('input[placeholder="Item name"]').trigger('blur')

    // No mutation occurs, so the component does not emit and the category stays Food.
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect((wrapper.props('modelValue') as ExpenseItem[])[0].category).toBe('Food')
  })
})
