# Quickstart: Dashboard Analytics

## 1. Accessing Insights

```typescript
import { useAnalyticsStore } from '@/stores/analytics'

const analytics = useAnalyticsStore()

// Reactively watch insights
console.log(`Current Grade: ${analytics.currentMonthSummary.grade}`)
console.log(
  `Burn vs Pace: ${analytics.currentMonthSummary.burnRate} vs ${analytics.currentMonthSummary.pace}`
)
```

## 2. Running a Simulation

```typescript
const result = analytics.simulateExpense({
  amount: 500,
  category: 'Entertainment'
})

if (result.projectedGrade !== result.baseGrade) {
  console.warn(`Warning: This will drop your grade to ${result.projectedGrade}!`)
}
```

## 3. High-Density Layout Pattern

```html
<div class="grid grid-cols-12 gap-4 pb-safe font-mono">
  <div class="col-span-6">
    <ScroogeIndexCard />
  </div>
  <div class="col-span-6">
    <BurnRateRing />
  </div>
</div>
```
