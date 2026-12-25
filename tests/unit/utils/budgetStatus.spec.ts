import { describe, expect, it } from 'vitest'
import { budgetStatus } from '@/utils/budgetStatus'
describe('budgetStatus', () => {
  it('covers thresholds and invalid budgets', () => {
    expect(budgetStatus(100, 79)).toBe('ok')
    expect(budgetStatus(100, 80)).toBe('warn')
    expect(budgetStatus(100, 100)).toBe('over')
    expect(budgetStatus(100, 120)).toBe('over')
    expect(budgetStatus(0, 10)).toBe('invalid')
    expect(budgetStatus(-1, 0)).toBe('invalid')
  })
})
