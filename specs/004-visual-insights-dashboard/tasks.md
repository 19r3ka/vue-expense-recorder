---
description: 'Task list for Visual Insights Dashboard implementation'
---

# Tasks: Visual Insights Dashboard

**Input**: Design documents from `/specs/004-visual-insights-dashboard/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Unit tests for analytics logic are REQUIRED to ensure Scrooge Index and Burn Rate accuracy. UI tests are optional but recommended for simulator interactions.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [x] T001 Install dependencies: `npm install apexcharts vue3-apexcharts @headlessui/vue`
- [x] T002 [P] Create directory structure: `src/utils/math/`, `src/components/dashboard/`
- [x] T003 [P] Create `src/utils/math/scroogeAggregator.ts` for pure calculation logic

---

## Phase 2: Foundational (Analytics Layer)

**Purpose**: Core calculation engine and state management

- [x] T004 Implement `aggregateMonthlyVitality` in `src/utils/math/scroogeAggregator.ts` (Refactor existing scrooge logic from feature 003 into this pure utility)
- [x] T005 [P] Create `tests/unit/utils/scroogeAggregator.spec.ts` and verify all edge cases (div by zero, month boundaries)
- [x] T006 Create `src/stores/analytics.ts` using `useExpensesStore` and `useBudgetsStore`
- [x] T007 Implement Pinia getters in `src/stores/analytics.ts`: `currentMonthSummary`, `previousMonthSummary`
- [x] T008 [P] Implement `simulateImpulse` action in `src/stores/analytics.ts`

**Checkpoint**: Analytics layer ready and verified with unit tests.

---

## Phase 3: User Story 1 - Real-time Scrooge Index Visualization (Priority: P1) 🎯 MVP

**Goal**: Display current health grade as the dashboard focal point.

**Independent Test**: Dashboard shows correct letter grade (A-F) based on local expense data.

### Implementation for User Story 1

- [x] T009 [P] [US1] Create `src/components/dashboard/VitalityGrade.vue` with focal letter grade and score
- [x] T010 [US1] Integrate `VitalityGrade` into `src/views/DashboardView.vue` using 12-column grid
- [x] T011 [US1] Ensure `VitalityGrade` uses `font-mono` and `tabular-nums` for all stats

---

## Phase 4: User Story 2 - Burn-Rate Progress Visualization (Priority: P1)

**Goal**: Visual comparison of spending velocity against budget pace.

**Independent Test**: Custom SVG indicator correctly reflects Pace vs Burn percentages.

### Implementation for User Story 2

- [x] T012 [P] [US2] Create `src/components/dashboard/BurnRateVisual.vue` as a custom SVG ring/arc component
- [x] T013 [US2] Implement color-shift logic in `BurnRateVisual` (green/amber/red based on velocity)
- [x] T014 [US2] Add `BurnRateVisual` to the dashboard grid in `src/views/DashboardView.vue`

---

## Phase 5: User Story 3 - Category Spending Breakdown (Priority: P2)

**Goal**: Show spend distribution and toggling between months.

**Independent Test**: Distribution chart matches the Top 5 + Other logic; month toggle updates chart.

### Implementation for User Story 3

- [x] T015 [P] [US3] Create `src/components/dashboard/CategoryDistribution.vue` using a high-density text grid with minimalist SVG sparklines; avoid interactive donuts to minimize "chart-junk"
- [x] T016 [US3] Implement month selection toggle UI in `src/views/DashboardView.vue`
- [x] T017 [US3] Update `CategoryDistribution` to support historical (normalized) comparison data

---

## Phase 6: User Story 4 - Impulse Purchase Simulator (Priority: P2)

**Goal**: Interactive "What-if" scenario tool for purchase decisions.

**Independent Test**: Entering an amount shows projected grade impact without persisting data.

### Implementation for User Story 4

- [x] T018 [P] [US4] Create `src/components/dashboard/ImpulseSimulator.vue` using `@headlessui/vue` for modal/overlay
- [x] T019 [US4] Implement amount input and category selector in simulator
- [x] T020 [US4] Connect simulator to `simulateImpulse` store action and display projected grade delta

---

## Phase N: Polish & Cross-Cutting Concerns

**Purpose**: Consistency, performance, and accessibility.

- [x] T021 Apply `pb-safe` Tailwind class to main layout container in `src/views/DashboardView.vue`
- [x] T022 Audit all labels for `font-mono` compliance
- [x] T023 [P] Add unit tests for `simulateImpulse` logic, normalized comparisons, and transience validation (ensuring simulator state is not leaked between sessions)
- [x] T024 Perform mobile responsiveness check on high-density grid

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies.
- **Foundational (Phase 2)**: Depends on Phase 1 logic setup.
- **User Stories (Phase 3-6)**: Depend on Phase 2 (Analytics Store).
  - US1 & US2 (P1) should be built first.
  - US3 & US4 (P2) can be built in parallel once store is stable.

### Implementation Strategy

- **MVP First**: Complete US1 and US2 to provide the core "Vitality" feedback.
- **Incremental Delivery**: Add Category Breakdown (US3) then Impulse Simulator (US4).

## Parallel Opportunities

- Pure math engine (T004) and Store setup (T006) can start together.
- Once store getters are defined, UI components (T009, T012, T015) can be developed in parallel by different team members.
