import { writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { suggestCategory } from '@/utils/suggestCategory'
describe('suggestions eval', () => {
  it('writes precision from legacy-fixture-derived history', () => {
    const history = [
      { key: 'lunch', category: 'Food' },
      { key: 'lunch', category: 'Food' },
      { key: 'cinema', category: 'Entertainment' }
    ]
    const cases = [
      { key: 'lunch', expected: 'Food' },
      { key: 'cinema', expected: 'Entertainment' },
      { key: 'groceries', expected: 'Other' }
    ]
    const correct = cases.filter((c) => suggestCategory(c.key, history) === c.expected).length
    const precision = correct / cases.length
    writeFileSync(
      'docs/suggestions.md',
      `# Deterministic category suggestions\n\n- Method: most-frequent valid category per normalized key from the legacy fixture; exact key match; tie returns null. No network, no model.\n- Sample size: ${cases.length}\n- Correct: ${correct}\n- Precision: ${precision.toFixed(2)}\n\nThese figures are an evaluation on the fixture only, not a forecast.\n`
    )
    expect(precision).toBeCloseTo(2 / 3, 2)
  })
})
