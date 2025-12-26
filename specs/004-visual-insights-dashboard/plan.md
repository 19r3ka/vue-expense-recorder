# Implementation Plan: Visual Insights Dashboard

**Branch**: `004-visual-insights-dashboard` | **Date**: 2025-12-25 | **Spec**: [specs/004-visual-insights-dashboard/spec.md](../spec.md)
**Input**: Feature specification from `/specs/004-visual-insights-dashboard/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Implement a high-performance visual dashboard for financial vitality. Key elements include a prominent "Scrooge Index" letter grade, reactive "Burn Rate" trend lines, and a category distribution chart. All analytics will be computed locally via Pinia getters to ensure zero-latency feedback. The UI will use a high-density CSS Grid for mobile, adhering to `font-mono`, `tabular-nums`, and `pb-safe` constraints.

## Technical Context

**Language/Version**: TypeScript 5.4, Vue 3.4  
**Primary Dependencies**: Pinia (State Management), Tailwind CSS (Grid/Styling), ApexCharts (Trend lines), @headlessui/vue (Simulator interactions)  
**Storage**: IndexedDB via Dexie.js (Current Monthly Data)  
**Testing**: Vitest (Unit tests for scrooge logic and aggregations)  
**Target Platform**: Modern Web (Mobile First / PWA)
**Project Type**: single
**Performance Goals**: <100ms reactivity for simulated spend; 60fps rendering during interactions.
**Constraints**: Zero-latency local analytics; font-mono labels; pb-safe layout for bottom nav. Prefer custom SVG for all sparklines and rings; ApexCharts is reserved only for complex trend lines if SVG maintenance exceeds 4 hours of development.
**Scale/Scope**: Month-to-date aggregation of up to 1000 transactions.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

- [x] **Narrow and Precise Typing**: All analytics results will be strictly typed (e.g. `ScroogeGrade`, `CategoryAggregate`).
- [x] **Schema-Driven Development**: Aggregates derive from authoritative `Expense` and `Budget` schemas.
- [x] **Component Decoupling**: Visual components (Charts) will be decoupled from math logic (Utils).
- [x] **Lean & Pragmatic Dependencies**: Hybrid approach: Custom SVG for vitality rings, ApexCharts for trend lines.
- [x] **Strict Consistency**: Monospaced tabular numbers for all financial data.

## Project Structure

### Documentation (this feature)

```text
specs/004-visual-insights-dashboard/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output (Aggregator logic)
└── tasks.md             # Phase 2 output
```

### Source Code (repository root)

```text
src/
├── components/
│   └── dashboard/
│       ├── BurnRateVisual.vue     # Custom SVG / Trend Line
│       ├── CategoryDistribution.vue # Donut/Bar Chart
│       ├── ImpulseSimulator.vue   # Transient Modal
│       └── VitalityGrade.vue      # Primary focal point
├── stores/
│   └── analytics.ts               # Local analytics store
└── utils/
    └── math/
        └── scroogeAggregator.ts   # Pure calculation logic
```

**Structure Decision**: Centralize all "Vitality" math in a pure utility file `scroogeAggregator.ts` to allow testing without store/state side-effects.

## Complexity Tracking

| Violation                   | Why Needed         | Simpler Alternative Rejected Because                                                                                          |
| --------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Hybrid Visualization (Apex) | UX Depth           | Custom SVG for trend lines is complex to maintain for interaction (tooltips).                                                 |
| High-Density Grid           | Mobile Information | Standard stacking hides too much data on small screens.                                                                       |
| ApexCharts                  | Interaction depth  | Simple SVG fails to provide accessible tooltips for trend-line data points without significant custom focus-management logic. |
