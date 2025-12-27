# Tasks: Expense Rectification (CRUD)

**Input**: Design documents from `specs/006-expense-rectification/`
**Prerequisites**: plan.md, spec.md

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup

- [x] T001 Create directory structure for ledger components: `src/components/ledger/`

---

## Phase 2: Foundational (Store Actions)

- [x] T002 [US1] Implement `deleteExpense` action in `src/stores/expenses.ts` using `db.expenses.delete`
- [x] T003 [US1] Add Vitest test for `deleteExpense` in `tests/unit/stores/expenses.spec.ts`
- [x] T004 [US1] Verify `updateExpense` in `src/stores/expenses.ts` handles all fields (it should already exist, but needs verification for full CRUD)

---

## Phase 3: User Story 1 - Quick Fix (P1) 🎯 MVP

**Goal**: Edit existing expense in a bottom drawer.

- [x] T005 [P] [US1] Create `ExpenseEditDrawer.vue` in `src/components/ledger/ExpenseEditDrawer.vue`
- [x] T006 [US1] Implement prepopulation logic in `ExpenseEditDrawer.vue` using selected expense data
- [x] T007 [US1] Update `src/views/DashboardView.vue` to trigger `ExpenseEditDrawer` when a transaction is tapped
- [x] T008 [US1] Integrate `updateExpense` store call into `ExpenseEditDrawer.vue`

---

## Phase 4: User Story 2 - Itemization Upgrade (P2)

**Goal**: Add/edit items for existing expenses.

- [x] T009 [US2] Integrate `LedgerEntry` component into `ExpenseEditDrawer.vue` for existing expenses
- [x] T010 [US2] Implement logic to toggle "Simple" vs "Itemized" mode in `ExpenseEditDrawer.vue`
- [x] T011 [US2] Enforce schema integrity: Amount must be sum of items if items exist

---

## Phase 5: User Story 3 - Location Correction (P3)

**Goal**: Update coordinates for past transactions.

- [x] T012 [US3] Integrate `LocationPickerModal` trigger into `ExpenseEditDrawer.vue`
- [x] T013 [US3] Ensure location updates are correctly merged into the expense object before saving

---

## Phase 6: User Story 4 - Deletion with Safety Check (P4)

**Goal**: Confirm deletion before removing data.

- [x] T014 [US4] Create `DeleteConfirmation.vue` (or use shadcn Dialog) in `src/components/ledger/DeleteConfirmation.vue`
- [x] T015 [US4] Add "Delete" button to `ExpenseEditDrawer.vue` that triggers the confirmation
- [x] T016 [US4] Wire confirmation "Yes" to `store.deleteExpense` and close drawer

---

## Phase 7: Polish

- [x] T017 [P] Add transition animations for the edit drawer
- [x] T018 Ensure toasts are shown for both update and delete successes
