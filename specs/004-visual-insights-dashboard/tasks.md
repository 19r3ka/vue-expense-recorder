---
description: 'Task list for Visual Insights Dashboard implementation'
---

# Tasks: Visual Insights Dashboard

**Input**: Design documents from `/specs/004-visual-insights-dashboard/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md

**Tests**: Unit tests for analytics logic are highly recommended to ensure accuracy of the Scrooge Index and Burn Rate calculations.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure.

- [x] T001 Install `apexcharts` and `vue3-apexcharts` dependencies in `package.json`
- [x] T002 [P] Create `src/utils/math/analytics.ts` for pure calculation logic
- [x] T003 [P] Create `src/stores/analytics.ts` for reactive state and aggregation

---

## Phase 2: Foundational (Analytics Layer)

**Purpose**: Core calculation engines that MUST be complete before UI can be built.

- [x] T004 Implement `calculateScroogeIndex` and `calculateBurnStats` in `src/utils/math/analytics.ts` (Refactor and migrate logic from Feature 003 `useScroogeIndex.ts`)
- [x] T005 Implement `currentMonthSummary` and `previousMonthSummary` getters in `src/stores/analytics.ts`
- [x] T006 [P] Implement `categoryDistribution` aggregation in `src/stores/analytics.ts`
- [x] T007 [P] Create `src/composables/useDashboardAnalytics.ts` to bridge store to UI
- [x] T025 [US1] Implement "No Budget" UI state in `ScroogeGradeCard.vue` (display "N/A" and CTA link)

**Checkpoint**: Analytics layer is ready and verified via unit tests.

---

## Phase 3: User Story 1 - Real-time Scrooge Index Visualization (Priority: P1)

**Goal**: Display current health grade on dashboard.

**Independent Test**: Dashboard shows correct letter grade from `useAnalyticsStore`.

### Implementation for User Story 1

- [x] T008 [P] [US1] Create `src/components/dashboard/ScroogeGradeCard.vue` using high-density grid
- [x] T009 [US1] Integrate `ScroogeGradeCard` into `src/views/DashboardView.vue`
- [x] T010 [US1] Verify reactive updates when new expenses are added in `src/stores/expenses.ts`

---

## Phase 4: User Story 2 - Burn-Rate Progress Visualization (Priority: P1)

**Goal**: Visual comparative progress of time vs money.

**Independent Test**: SVG ring/bar correctly maps Pace vs Burn ratios.

### Implementation for User Story 2

- [x] T011 [P] [US2] Create `src/components/dashboard/BurnRateVisual.vue` as a custom SVG component
- [x] T012 [US2] Implement color-shift logic (green to red) based on `isOverPace` in `BurnRateVisual.vue`
- [x] T013 [US2] Add `BurnRateVisual` to the Dashboard grid in `src/views/DashboardView.vue`

---

## Phase 5: User Story 3 - Category Spending Breakdown (Priority: P2)

**Goal**: Visual distribution of spending.

**Independent Test**: ApexChart/Custom Chart renders matching the `categoryDistribution` data.

### Implementation for User Story 3

- [x] T014 [P] [US3] Create `src/components/dashboard/CategoryBreakdown.vue` using ApexCharts
- [x] T015 [US3] Implement month-toggling support (Current vs Previous) in `src/stores/analytics.ts` and UI
- [x] T016 [US3] Add `CategoryBreakdown` to `src/views/DashboardView.vue`

---

## Phase 6: User Story 4 - Impulse Purchase Simulator (Priority: P2)

**Goal**: Interactive "What-if" scenario tool.

**Independent Test**: Entering $500 shows a predicted grade drop without saving data.

### Implementation for User Story 4

- [x] T017 [P] [US4] Implement `simulateExpense` action in `src/stores/analytics.ts`
- [x] T018 [US4] Create `src/components/dashboard/ImpulseSimulator.vue` using @headlessui/vue for modal/overlay
- [x] T019 [US4] Add trigger for `ImpulseSimulator` in `src/views/DashboardView.vue`
- [x] T020 [US4] Verify simulator state is transient and resets on close

---

## Phase N: Polish & Cross-Cutting Concerns

**Purpose**: Consistency and quality refinements.

- [x] T021 Apply `font-mono` and `tabular-nums` to all labels in `src/components/dashboard/*`
- [x] T022 [P] Verify `pb-safe` layout compliance in `src/views/DashboardView.vue`
- [x] T023 [P] Add unit tests for `simulateExpense` logic and edge cases (e.g. first day of month) in `tests/unit/stores/analytics.spec.ts`
- [x] T024 Perform mobile responsiveness audit on high-density grid

---

## Dependencies & Execution Order

1. **Phase 1 & 2** (Setup & Analytics) are strictly foundational and block all US implementation.
2. **User Stories 1 & 2** (Grade & Burn) are P1 and should be implemented first.
3. **User Story 3** (Categories) can run in parallel with P1 if store logic is stable.
4. **User Story 4** (Simulator) depends on US1 logic being fully stable in the store.

## Parallel Opportunities

- Store logic (T005, T006) can be written while UI skeletons (T008, T011) are being drafted.
- Different US components can be developed in parallel once the `useDashboardAnalytics` composable is defined.

## Implementation Strategy

### MVP First (User Story 1 & 2)

1. Complete setup and analytics store for current month.
2. Build Grade Card and Burn Rate Ring.
3. **VALIDATE**: Ensure Grade matches current spending velocity.

### Incremental Delivery

1. Add historical comparison (Previous Month).
2. Add Category Breakdown chart.
3. Add Impulse Simulator as the "Pro-Tool" final increment.
