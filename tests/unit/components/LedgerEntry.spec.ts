import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import LedgerEntry from '@/components/ledger/LedgerEntry.vue'
import { createI18n } from 'vue-i18n'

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
    ]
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
    expect(emitted![0][0]).toHaveLength(1)
  })
})
