import { describe, expect, it } from 'vitest'
import en from '@/locales/en.json'
import fr from '@/locales/fr.json'
describe('budget alert locales', () => {
  it('both locales have same alert keys', () => {
    const keys = (o: Record<string, unknown>) =>
      Object.keys((o.budgetAlerts ?? {}) as object).sort()
    expect(keys(en)).toEqual(keys(fr))
    expect(keys(en)).toEqual(['invalid', 'ok', 'over', 'warn'])
  })
})
