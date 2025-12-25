# Implementation Plan: Visual Insights Dashboard

**Branch**: `004-visual-insights-dashboard` | **Date**: 2025-12-25 | **Spec**: [specs/004-visual-insights-dashboard/spec.md](../spec.md)
**Input**: Feature specification from `/specs/004-visual-insights-dashboard/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Implement a high-performance visual dashboard for financial vitality. Key elements include real-time "Scrooge Index" grade display, a comparative "Burn vs Pace" visualization using custom reactive SVG components, and an impulse purchase simulator. All analytics will be computed locally in Pinia getters to ensure zero-latency feedback, with a mobile-first high-density grid layout adhering to `pb-safe` and `font-mono` constraints.

## Technical Context

**Language/Version**: TypeScript 5.4, Vue 3.4
**Primary Dependencies**: Pinia (State/Analytics), Tailwind CSS (Grid/Styling), @headlessui/vue (Simulator Modal), Lucide Vue Next (Icons).
**Storage**: IndexedDB (via Dexie.js) for historical data access.
**Testing**: Vitest (Unit tests for analytics logic).
**Target Platform**: Modern Web (Mobile First).
**Project Type**: Single Project (Vue SPA).
**Performance Goals**: 60fps interaction speed; <100ms simulator feedback.
**Constraints**:

- All analytics MUST be local (zero-latency).
- UI MUST use `font-mono` for all labels and financial figures.
- Layout MUST be compliant with `pb-safe` for mobile safe-areas.
- High-density CSS Grid for mobile dashboard.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

- [x] **Narrow and Precise Typing**: Strict interfaces for `DashboardInsights` and `SimulatorResult`.
- [x] **Schema-Driven Development**: Analytics will aggregate data based on authoritative `Expense` and `Budget` schemas.
- [x] **Component Decoupling**: Analytics logic moved from UI components to Pinia getters/actions.
- [x] **Lean Dependencies**: Custom SVG visualizations favored over heavy charting libraries for performance and bundle size.
- [x] **Strict Consistency**: Use of `tabular-nums` and `font-mono` for financial consistency.

## Project Structure

### Documentation (this feature)

```text
specs/004-visual-insights-dashboard/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
└── tasks.md             # Phase 2 output
```

### Source Code (repository root)

```text
src/
├── components/
│   └── dashboard/
│       ├── BurnRateVisual.vue     # Custom SVG dual-metric ring/bar
│       ├── CategoryBreakdown.vue  # Category distribution chart
│       └── ImpulseSimulator.vue   # Transient simulation overlay
├── composables/
│   └── useDashboardAnalytics.ts   # Bridge between Pinia and UI
├── stores/
│   └── analytics.ts               # Local analytics and getters
└── utils/
    └── math/
        └── analytics.ts           # Pure math functions for scrooge logic
```

**Structure Decision**: Add `stores/analytics.ts` to centralize computation and separate it from raw data management in `expenses.ts`.

## Complexity Tracking

| Violation                         | Why Needed              | Simpler Alternative Rejected Because                                               |
| --------------------------------- | ----------------------- | ---------------------------------------------------------------------------------- |
| Hybrid Visualization (Custom SVG) | Performance & Precision | Standard libraries are too heavy or inflexible for the "Burn vs Pace" dual-visual. |
