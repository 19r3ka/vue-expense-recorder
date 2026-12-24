import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import TransactionItem from '@/components/dashboard/TransactionItem.vue'
import en from '@/locales/en.json'
import type { Expense } from '@/schemas/expense.schema'

vi.mock('@/composables/formatting/useFormattingProvider', () => ({
  useFormatting: () => ({
    formatCurrency: (amount: number, currency = 'XOF') => `${currency} ${amount}`,
    formatWeight: (grams: number) => `${grams}g`,
    formatHeight: (cm: number) => `${cm}cm`
  })
}))

const i18n = createI18n({
  legacy: false,
  locale: 'en',
  messages: { en }
})

function makeExpense(category: string): Expense {
  return {
    id: 'exp-1',
    userId: 'user-1',
    description: 'Sample expense',
    amount: 25,
    currency: 'XOF',
    category: category as Expense['category'],
    date: '2026-12-23T10:00:00.000Z',
    items: [
      {
        id: 'item-1',
        description: 'Sample item',
        category: category as Expense['category'],
        quantity: 1,
        unitPrice: 25,
        total: 25
      }
    ],
    createdAt: '2026-12-23T10:00:00.000Z',
    updatedAt: '2026-12-23T10:00:00.000Z'
  }
}

function mountItem(category: string) {
  return mount(TransactionItem, {
    props: { expense: makeExpense(category) },
    global: { plugins: [i18n] }
  })
}

describe('TransactionItem category rendering', () => {
  it('renders readable localized category labels for multi-word categories', () => {
    expect(mountItem('HealthPersonalCare').text()).toContain('Health / Personal Care')
    expect(mountItem('GiftDonation').text()).toContain('Gift / Donation')
    expect(mountItem('HouseholdSupply').text()).toContain('Household supply')
    expect(mountItem('HealthPersonalCare').text()).not.toContain('HEALTHPERSONALCARE')
  })

  it('does not apply the green health color to HealthPersonalCare category text', () => {
    const wrapper = mountItem('HealthPersonalCare')
    const categorySpan = wrapper
      .findAll('span')
      .find((span) => span.text() === 'Health / Personal Care')

    expect(categorySpan).toBeTruthy()
    expect(categorySpan!.classes()).not.toContain('text-health')
  })

  it('renders a meaningful non-ellipsis icon for every category', () => {
    const categories = [
      'Clothing',
      'Entertainment',
      'Food',
      'GiftDonation',
      'HealthPersonalCare',
      'HouseholdSupply',
      'Housing',
      'Personal',
      'Transportation',
      'Utilities',
      'Other'
    ]

    const iconClasses = new Set<string>()
    for (const category of categories) {
      const wrapper = mountItem(category)
      const svg = wrapper.find('svg')
      expect(svg.exists()).toBe(true)
      expect(wrapper.find('.lucide-more-horizontal').exists()).toBe(false)
      expect(wrapper.find('.lucide-ellipsis').exists()).toBe(false)
      iconClasses.add(svg.classes().join(' '))
    }

    // Categories should not all fall back to the same generic icon.
    expect(iconClasses.size).toBeGreaterThan(5)
  })
})
