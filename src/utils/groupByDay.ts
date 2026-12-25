export function groupByDay<T extends { occurred_on: string }>(
  items: T[]
): Array<{ day: string; items: T[] }> {
  const map = new Map<string, T[]>()
  const order: string[] = []
  for (const item of items) {
    if (!map.has(item.occurred_on)) {
      map.set(item.occurred_on, [])
      order.push(item.occurred_on)
    }
    map.get(item.occurred_on)!.push(item)
  }
  return order.map((day) => ({ day, items: [...(map.get(day) ?? [])] }))
}
