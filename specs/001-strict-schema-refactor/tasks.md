---
description: 'Task list for Strict Schema Refactor'
---

# Tasks: Strict Schema Refactor

**Input**: Design documents from `/specs/001-strict-schema-refactor/`
**Prerequisites**: plan.md, spec.md, data-model.md, contracts/, research.md

**Tests**: Unit tests are REQUIRED with coverage enforcement.

**Organization**: Tasks are grouped by user story, preceded by a robust setup phase for the major tech stack migration.

## Phase 1: Setup & Quality Infrastructure

**Purpose**: Establish the new tech stack (Tailwind/Shadcn/Dexie), remove legacy tech (Vuetify), and enforce strict code quality.

- [x] T001 Uninstall legacy dependencies: vuetify, vite-plugin-vuetify, @mdi/font, pouchdb*, idb* (if fully replacing) from package.json
- [x] T002 Install new dependencies: zod, dexie, tailwindcss, postcss, autoprefixer, shadcn-vue, lucide-vue-next, class-variance-authority, clsx, tailwind-merge in package.json
- [x] T003 Install quality tools: husky, lint-staged, jscpd, vitest, @vitest/coverage-v8, @vue/test-utils in package.json
- [x] T004 [P] Configure Tailwind CSS: Create `tailwind.config.js` and `postcss.config.js`; replace `src/assets/main.css` content with Tailwind directives
- [x] T005 [P] Configure ESLint (`.eslintrc.cjs`) and Prettier (`.prettierrc.json`) for strict rules (no any, strict boolean expressions)
- [x] T006 Configure Vitest in `vitest.config.ts` with coverage thresholds (e.g., 80% lines/branches)
- [x] T007 Configure Copy-Paste Detector in `.jscpd.json` (exclude tests/dist)
- [x] T008 Setup Husky hooks: `pre-commit` (lint-staged), `post-commit` (vitest run --coverage, jscpd)
- [x] T009 Clean up `src/main.ts` and `vite.config.ts` to remove Vuetify plugins and imports
- [x] T010 Initialize shadcn-vue: Run init command or manually setup `components.json` and `src/lib/utils.ts` (cn helper)

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core schemas, types, and database infrastructure.

- [x] T011 Create `src/errors/AppErrors.ts` defining `AppError` union, `ValidationError`, `IndexedDBError`
- [x] T012 Create `src/utils/result.ts` for `Result<T, E>` type definition
- [x] T013 Create `src/schemas/expense.ts` with Zod schemas matching `contracts/domain-schema.ts` (Expense, Category, etc.)
- [x] T014 [P] Create `src/utils/formatters.ts` for currency and date formatting
- [x] T015 Setup Dexie DB instance in `src/db/dexie.ts` defining the `expenses` table and indices
- [x] T016 Setup Shadcn primitives needed for forms (Input, Select, Button, Card, Label, etc.) in `src/components/ui/`

**Checkpoint**: Quality pipeline active. Core types ready. UI primitives available.

---

## Phase 3: User Story 1 - Reliable Expense Entry (Priority: P1) 🎯 MVP

**Goal**: Enforce strict typing and migrate the expense creation flow to the new stack.

**Independent Test**: Schema validation unit tests pass. Form UI works without Vuetify.

### Tests & Validation

- [x] T017 [P] [US1] Create unit tests for Expense Zod schema in `tests/unit/schemas/expense.spec.ts` (Coverage required)
- [x] T018 [P] [US1] Create unit tests for Store Logic in `tests/unit/stores/expenses.spec.ts`

### Implementation

- [x] T019 [US1] Implement `createExpense` and `readExpenses` in `src/stores/expenses.ts` using Dexie + Zod (Strict types, no `any`)
- [x] T020 [US1] Refactor `src/stores/expenses.ts` state/getters to remove `any` and use `Expense` type
- [x] T021 [US1] **Rewrite** `src/components/ExpenseFormNew.vue` using Tailwind + Shadcn components (Input, Select, Button) - ABANDON Vuetify markup
- [x] T022 [US1] **Rewrite** `src/components/ExpensesList.vue` and `ExpensesListItem.vue` using Tailwind + Shadcn (Card, Table) - ABANDON Vuetify markup
- [x] T023 [US1] Integrate `src/utils/formatters.ts` into the new components

**Checkpoint**: Core expense flow works with new UI and strict backend.

---

## Phase 4: User Story 2 - Offline Location Context (Priority: P2)

**Goal**: Decouple location logic and migrate map UI.

**Independent Test**: Location label persists offline. Map component renders correctly in Tailwind layout.

### Tests & Validation

- [x] T024 [P] [US2] Unit test for `useGeolocationMap` composable in `tests/unit/composables/useGeolocationMap.spec.ts`

### Implementation

- [x] T025 [P] [US2] Create `src/composables/useGeolocationMap.ts` extracting logic from legacy component
- [x] T026 [US2] **Rewrite** `src/components/MyGeolocationInput.vue` (and related map components) using Tailwind layout - ABANDON Vuetify
- [x] T027 [US2] Update `src/stores/expenses.ts` to populate `Location.label` on save
- [x] T028 [US2] Ensure `ExpensesListItem.vue` displays location label using new design

**Checkpoint**: Location features migrated and optimized.

---

## Phase 5: User Story 3 - Predictable Error Handling (Priority: P3)

**Goal**: Typed errors and UI feedback.

**Independent Test**: Mock failures trigger specific UI error states (Toasts/Alerts).

### Implementation

- [x] T029 [US3] Update `src/stores/expenses.ts` to return `IndexedDBError` / `ValidationError`
- [x] T030 [US3] Install/Setup Shadcn `Toast` or `Alert` component in `src/components/ui/`
- [x] T031 [US3] Implement error handling in `src/components/ExpenseFormNew.vue` to show Validation errors inline and System errors via Toast

**Checkpoint**: Robust error handling in new UI.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Cleanup and final verification of quality metrics.

- [x] T032 Run `npm run type-check` and ensure 0 errors
- [x] T033 Run `npm run lint` and ensure 0 warnings
- [x] T034 Run `npm run test:unit` and verify coverage meets thresholds (configured in T006)
- [x] T035 Run `npx jscpd` to verify no excessive duplication
- [x] T036 **Rewrite** `App.vue` / `AppShell.vue` / Layouts to remove any remaining Vuetify structure (v-app, v-main) and use HTML5/Tailwind
- [x] T037 Update `README.md` with new tech stack details and quality command instructions

---

## Dependencies & Execution Order

- **Setup (Phase 1)**: CRITICAL. Must remove Vuetify and install new stack before ANY component work.
- **Foundational (Phase 2)**: Depends on Setup.
- **US1 (Phase 3)**: Major UI rewrite. Depends on Setup + Foundational.
- **US2 (Phase 4)**: UI rewrite. Depends on Setup.
- **US3 (Phase 5)**: Depends on US1/UI components.

## Implementation Strategy

1.  **"Rip and Replace" Setup**: First, strip Vuetify and get the build running with Tailwind/Shadcn/Vitest.
2.  **Backend Core**: Implement Zod/Dexie layer (Tests first).
3.  **UI Migration**: Rebuild one major component at a time (Form -> List -> Map) using the new design system.
4.  **Verification**: Rely on strict hooks to catch regressions or sloppiness immediately.
