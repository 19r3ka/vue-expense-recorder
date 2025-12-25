# Research: Visual Insights & Local Analytics

**Feature**: 004-visual-insights-dashboard
**Date**: 2025-12-25

## 1. Custom SVG "Burn vs Pace" Visualization

### Decision

Implement a custom SVG component that overlays two progress indicators.

- **Pace (Time)**: A static background or secondary colored line representing `(CurrentDay / TotalDays)`.
- **Burn (Money)**: A primary colored foreground line representing `(CurrentSpend / MonthlyBudget)`.
- **Logic**: Use SVG `stroke-dasharray` for rings or simple `rect` widths for linear bars.
- **Rationale**: Minimal bundle footprint, full control over styling (e.g., color shifting from green to red when Burn > Pace).

## 2. Local Analytics Store (Pinia)

### Decision

Create `useAnalyticsStore` that consumes `useExpensesStore` and `useBudgetsStore`.

- **Getters**:
  - `currentMonthSummary`: Aggregates spend, scrooge grade, and burn stats for the active month.
  - `previousMonthSummary`: Same for the previous month.
  - `categoryDistribution`: Returns `Array<{ category: string, amount: number, percentage: number }>`.
- **Actions**:
  - `simulateExpense(amount, category)`: Returns a virtual `ScroogeIndex` without committing to the DB.
- **Performance**: Use memoized selectors if spending list grows large (>1000 items).

## 3. High-Density CSS Grid Layout

### Decision

Use a 12-column grid system with Tailwind.

- **Grid Pattern**:
  - Top: Large Grade Card (6 columns) + Burn Rate Ring (6 columns).
  - Middle: 2x2 Category Stat Grid.
  - Bottom: Full-width Distribution Chart.
- **Mobile Safe Areas**: Apply `pb-safe` to the main container to ensure the persistent BottomNav doesn't obscure analytics.

## 4. Charting Library (Hybrid Selection)

### Decision

For "Trends" (User Story 3/Comparison), use **ApexCharts**.

- **Reasoning**: Best balance of performance and mobile features (zoom, touch tooltips).
- **Fallback**: If trend complexity is low, stick to Custom SVG to maintain the "Lean Dependency" principle.
