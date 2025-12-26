# Quickstart: Dashboard Analytics

## 1. Using the Analytics Store

The `useAnalyticsStore` provides pre-calculated insights for the current month.

```typescript
import { useAnalyticsStore } from '@/stores/analytics'

const analytics = useAnalyticsStore()

// Access the current month summary
console.log(`Current Grade: ${analytics.currentSummary.grade}`)
console.log(`Burn Rate: ${analytics.currentSummary.burnRate * 100}%`)
```

## 2. Triggering a Simulation

Simulate a purchase without persisting data.

```typescript
const result = analytics.simulateImpulse(500, 'Entertainment')

if (result.delta < -5) {
  alert(
    `Warning: This purchase will drop your grade from ${result.originalGrade} to ${result.projectedGrade}`
  )
}
```

## 3. High-Density Layout Pattern

Use the 12-column grid for mobile dashboards.

```html
<div class="grid grid-cols-12 gap-4 pb-safe font-mono">
  <div class="col-span-12">
    <VitalityGrade :grade="grade" />
  </div>
  <div class="col-span-6">
    <BurnRateRing :burn="burn" :pace="pace" />
  </div>
  <!-- ... -->
</div>
```
