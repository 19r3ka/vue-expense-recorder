---
description: 'Task list for Itemized Expense Logging'
---

# Tasks: Itemized Expense Logging

**Input**: Design documents from `/specs/002-itemized-expenses/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Unit tests are REQUIRED for calculation logic and Zod validation (SC-002).

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Naming conventions and UI primitives.

- [x] T001 Rename `src/schemas/expense.ts` to `src/schemas/expense.schema.ts` (Note: Verify no active feature branch conflicts)
- [x] T002 Update all imports of expense schema in `src/stores/expenses.ts` and `src/components/`
- [x] T003 [P] Add shadcn-vue `Table` components to `src/components/ui/table/`

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core schema and store logic updates.

- [x] T004 Update `src/schemas/expense.schema.ts` with `ExpenseItemSchema` and updated `ExpenseSchema` using Zod v4 syntax (z.uuid, z.datetime)
- [x] T005 [P] Implement `syncTotal`, `addItem`, `removeItem` actions in `src/stores/expenses.ts`
- [x] T006 Implement validation early returns in `src/stores/expenses.ts` for type safety

**Checkpoint**: Foundation ready - itemized data model and state management in place.

---

## Phase 3: User Story 1 - Itemized Entry & Calculation (Priority: P1) 🎯 MVP

**Goal**: Basic multi-item entry with auto-calculation.

**Independent Test**: Add 3 items, verify total matches sum.

### Tests for User Story 1 (Required)

- [x] T007 [P] [US1] Create unit tests for total auto-calculation in `tests/unit/stores/expenses.spec.ts`
- [x] T008 [P] [US1] Create Zod validation tests for item-parent integrity (including zero quantity and empty list cases) in `tests/unit/schemas/expense.spec.ts`

### Implementation for User Story 1

- [x] T009 [US1] Implement itemized table entry UI in `src/components/ExpenseFormNew.vue`
- [x] T010 [US1] Integrate `syncTotal` action into item input change events in `src/components/ExpenseFormNew.vue`
- [x] T011 [US1] Implement read-only mode for `amount` field when items exist in `src/components/ExpenseFormNew.vue` (FR-007)

**Checkpoint**: US1 fully functional and testable independently.

---

## Phase 4: User Story 2 - Smart Description Generation (Priority: P2)

**Goal**: Auto-generate summary description from item names.

**Independent Test**: Click "Generate Description" with items "Apple, Banana, Pear", verify it becomes "Apple, Banana, and 1 other".

### Implementation for User Story 2

- [x] T012 [US2] Implement description generator helper with unit tests for 1, 2, 3, and 10+ items in `src/utils/stringUtils.ts` (FR-006)
- [x] T013 [US2] Add "Auto-generate Description" button/action in `src/components/ExpenseFormNew.vue`
- [x] T014 [US2] Add logic to prevent overwrite of manual descriptions unless explicitly requested (US2-AS3)

**Checkpoint**: US2 functional.

---

## Phase 5: User Story 3 - Item Management (Priority: P3)

**Goal**: Refine item management (delete/reorder).

**Independent Test**: Delete an item, verify total updates immediately.

### Implementation for User Story 3

- [x] T015 [US3] Add delete button/icon to item rows in `src/components/ExpenseFormNew.vue`
- [x] T016 [US3] Add validation error highlighting for individual item rows in `src/components/ExpenseFormNew.vue`
- [x] T017 [US3] Implement logic to revert `amount` to manual entry when all items are deleted (FR-008)

**Checkpoint**: Item management complete.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Verification and cleanup.

- [x] T018 Run `npm run type-check` and fix any strict type violations
- [x] T019 Run `npm run lint` and ensure DRY principles are respected
- [x] T020 [P] Update `specs/002-itemized-expenses/quickstart.md` with final API details
- [x] T021 Manual verification: Confirm 10-item entry time goal (SC-001) is met

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - must run first.
- **Foundational (Phase 2)**: Depends on Phase 1 completion.
- **US1 (Phase 3)**: Depends on Phase 2.
- **US2 (Phase 4)**: Depends on US1 (requires items to generate description).
- **US3 (Phase 5)**: Depends on US1.
- **Polish (Phase 6)**: Depends on all stories.

### Parallel Opportunities

- T003 (UI Primitives) can run parallel to T001/T002.
- T005 (Store) can run parallel to T004 (Schema).
- T007/T008 (Tests) can run parallel to T009/T010 (UI).

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Setup + Foundational.
2. Complete US1 Implementation + Tests.
3. **STOP and VALIDATE**: Confirm auto-calculation and data integrity.

### Incremental Delivery

1. Setup UI primitives.
2. Update Data Model.
3. Build US1 (Core).
4. Add US2 (UX).
5. Add US3 (Management).
6. Polish.
