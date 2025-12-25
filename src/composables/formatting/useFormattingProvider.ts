import { provide, inject, type InjectionKey } from 'vue'

export interface FormattingTools {
  formatCurrency: (amount: number, currency?: string) => string
  formatWeight: (grams: number) => string
  formatHeight: (cm: number) => string
}

const FormattingKey: InjectionKey<FormattingTools> = Symbol('FormattingTools')

export function createFormattingProvider() {
  const formatCurrency = (amount: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(amount)
  }

  const formatWeight = (grams: number) => {
    if (grams >= 1000) {
      return `${(grams / 1000).toFixed(2)}kg`
    }
    return `${grams}g`
  }

  const formatHeight = (cm: number) => {
    return `${cm}cm`
  }

  const tools: FormattingTools = {
    formatCurrency,
    formatWeight,
    formatHeight
  }

  provide(FormattingKey, tools)
  return tools
}

export function useFormatting() {
  const context = inject(FormattingKey)
  if (!context) {
    throw new Error('useFormatting must be used within a provider')
  }
  return context
}
