import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import CategoryDistribution from '@/components/dashboard/CategoryDistribution.vue'
import en from '@/locales/en.json'

const i18n = createI18n({
  legacy: false,
  locale: 'en',
  messages: { en }
})

describe('CategoryDistribution', () => {
  it('renders readable localized labels for multi-word categories', () => {
    const wrapper = mount(CategoryDistribution, {
      props: {
        totalSpend: 100,
        distribution: [
          { name: 'GiftDonation', amount: 60 },
          { name: 'HealthPersonalCare', amount: 40 }
        ]
      },
      global: { plugins: [i18n] }
    })

    expect(wrapper.text()).toContain('Gift / Donation')
    expect(wrapper.text()).toContain('Health / Personal Care')
    expect(wrapper.text()).not.toContain('GIFTDONATION')
    expect(wrapper.text()).not.toContain('HEALTHPERSONALCARE')
    expect(wrapper.text()).toContain('60%')
    expect(wrapper.text()).toContain('40%')
  })
})
