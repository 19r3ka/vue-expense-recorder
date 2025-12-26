# Research: Visual Insights & High-Performance Analytics

**Feature**: 004-visual-insights-dashboard
**Date**: 2025-12-25

## 1. Zero-Latency Analytics Strategy

### Unknown

How to ensure complex aggregations (Burn vs Pace) feel instantaneous on mobile?

### Decision

Implement "Reactive Selective Aggregators" using Pinia getters.

- **Rationale**: Since the database is local (IndexedDB), we can keep the current month's transactions in memory within the store. Getters are cached, ensuring that updating an expense only triggers a re-calc of the affected month.
- **Alternative**: recalculating on every render (rejected due to battery/performance impact on mobile).

## 2. "Burn vs Pace" Visualization

### Unknown

Custom SVG vs Chart Library for the dual-metric velocity indicator.

### Decision

Custom SVG with `stroke-dasharray`.

- **Rationale**: This indicator needs to be extremely lightweight and high-contrast. Overlapping a "Time" arc with a "Spend" arc allows for a "Progress Ring" feel that aligns with health/vitality aesthetics.
- **Styling**: Adheres to Constitution by using `font-mono` for the central percentage text.

## 3. Trend Line Implementation

### Unknown

Library choice for the month-over-month trend.

### Decision

**ApexCharts**.

- **Rationale**: It handles large datasets (daily snapshots) well and provides mobile-friendly touch interactions (tooltips) out of the box. It will be used for the "Top 3 Categories" and "Total Burn Trend."
- **Configuration**: Strictly limited to `sparkline` mode or minimal axes to avoid "chart-junk."

## 4. Mobile Safe Area & Density

### Decision

- **Layout**: 12-column CSS Grid.
- **Safe Area**: Use `padding-bottom: env(safe-area-inset-bottom)` combined with a `pb-safe` Tailwind utility.
- **Focus**: The Letter Grade (Primary Focal Point) will occupy the top 1/3 of the dashboard.
