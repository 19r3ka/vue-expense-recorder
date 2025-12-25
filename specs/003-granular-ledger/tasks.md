---
description: 'Task list for Granular Ledger implementation'
---

# Tasks: Granular Ledger Data Layer

**Input**: Design documents from `/specs/003-granular-ledger/`
**Prerequisites**: plan.md, spec.md, data-model.md, contracts/expense.schema.ts

**Tests**: Tests are generated only where critical logic warrants verification (Scoring, Integrity).

**Organization**: Tasks are grouped by user story (P1..P3) to enable independent implementation and testing.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and dependency management.

- [x] T001 Install @headlessui/vue dependency in package.json
- [x] T002 [P] Create `src/components/ledger/` and `src/composables/` directories if missing

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core schema updates and utility logic required by all stories.

**⚠️ CRITICAL**: Must complete before user stories.

- [ ] T003 Update `src/schemas/expense.schema.ts` with new Zod definitions (Item, Budget, Integrity Checks)
- [ ] T004 [P] Update `src/data/categories.ts` to include `type: 'ESSENTIAL' | 'DISCRETIONARY'` metadata
- [ ] T005 [P] Create `Budget` interface/type in `src/types/budget.ts` (or reuse schema inference)

**Checkpoint**: Zod schemas are strict and ready.

---

## Phase 3: User Story 1 - Itemized Transaction Entry (Priority: P1)

**Goal**: Enable creation of expenses with sub-items.
**Independent Test**: Can save a transaction with 2 items and verify it persists in Dexie.

### Implementation for User Story 1

- [ ] T006 [P] [US1] Update `src/stores/expenses.ts` to support `items` array in `addExpense` action
- [ ] T007 [US1] Create `src/components/ledger/LedgerEntry.vue` using Headless UI Combobox for category selection
- [ ] T008 [US1] Implement dynamic row addition/removal in `LedgerEntry.vue`
- [ ] T009 [US1] Integrate `LedgerEntry` into the main `ExpenseForm` (or replace it)

**Checkpoint**: User can visually add items and save them.

---

## Phase 4: User Story 2 - Data Integrity & Validation (Priority: P1)

**Goal**: Enforce sum integrity (Total == Sum(Items)).
**Independent Test**: Form shows error if sums mismatch; Store throws error if `safeParse` fails.

### Tests for User Story 2

- [ ] T010 [P] [US2] Create unit test `tests/unit/schemas/expense.spec.ts` verifying Zod refinements for sum integrity

### Implementation for User Story 2

- [ ] T011 [US2] Implement real-time validation in `LedgerEntry.vue` (Total field vs Sum calculation)
- [ ] T012 [US2] Enforce `ExpenseSchema.parse` in `src/stores/expenses.ts` before Dexie write
- [ ] T013 [US2] Display strict error feedback in UI for mismatching sums

**Checkpoint**: Impossible to save invalid math.

---

## Phase 5: User Story 3 - Financial Health Scoring (Scrooge Index) (Priority: P2)

**Goal**: Calculate and display the "Scrooge Index" based on spending behavior.
**Independent Test**: Mock 3 budgets and 10 expenses, verify Score output matches manual calculation.

### Implementation for User Story 3

- [ ] T014 [P] [US3] Create `src/stores/budgets.ts` to manage Budget entities (CRUD)
- [ ] T015 [P] [US3] Implement `useScroogeIndex.ts` composable with Velocity, Discipline, Quality algorithms
- [ ] T016 [US3] Create `src/components/dashboard/HealthScoreCard.vue` to visualize the 3 sub-scores and Grade
- [ ] T017 [US3] Add `HealthScoreCard` to `DashboardView.vue`

**Checkpoint**: Dashboard shows a live score.

---

## Phase 6: User Story 4 - Auto-Categorization (Priority: P3)

**Goal**: Auto-suggest categories based on description keywords.
**Independent Test**: Type "Uber" -> Category becomes "Transportation".

### Implementation for User Story 4

- [ ] T018 [P] [US4] Create `src/composables/useAutoCategorization.ts` with keyword-rule engine
- [ ] T019 [US4] Integrate auto-categorization into `LedgerEntry.vue` (watch `description` field)
- [ ] T020 [US4] Implement `WeightedCategory` logic in `useAutoCategorization` to derive Parent Category from Items

**Checkpoint**: Typing "Coffee" suggests "Food".

---

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T021 Apply `tabular-nums` class to all financial figures
- [x] T022 Ensure `font-mono` is used for input fields in `LedgerEntry`
- [x] T023 Verify `pb-safe` is applied to bottom sheets/navs for mobile
- [x] T024 Run full type check `npm run type-check` and fix new strictness errors

---

## Dependencies & Execution Order

1.  **Phase 1 & 2** (Setup/Foundation) are blocking.
2.  **Phase 3 & 4** (Itemization & Integrity) should be done together or US1 -> US2.
3.  **Phase 5** (Scoring) is independent of UI, depends on Schema (Phase 2).
4.  **Phase 6** (Auto-cat) is independent logic, integrates into UI (Phase 3).

## Parallel Opportunities

- **Frontend vs Logic**: One dev can build `LedgerEntry.vue` (UI) while another writes `useScroogeIndex.ts` (Logic).
- **Stores**: `budgets.ts` can be written in parallel with `expenses.ts` updates.
- **Tests**: Unit tests for Schema (T010) can be written any time after Phase 2.
