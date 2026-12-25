import { describe, expect, it } from 'vitest'
import { groupByDay } from '@/utils/groupByDay'
describe('groupByDay', () => {
  it('groups 1000 records stably without mutating input', () => {
    const input = Array.from({ length: 1000 }, (_, i) => ({
      id: i,
      occurred_on: `2026-01-${String((i % 5) + 1).padStart(2, '0')}`
    }))
    const snap = JSON.stringify(input)
    const groups = groupByDay(input)
    expect(groups.map((g) => g.day)).toEqual([
      '2026-01-01',
      '2026-01-02',
      '2026-01-03',
      '2026-01-04',
      '2026-01-05'
    ])
    expect(groups.map((g) => g.items.length)).toEqual([200, 200, 200, 200, 200])
    expect(JSON.stringify(input)).toBe(snap)
  })
})
