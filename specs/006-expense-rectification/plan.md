# Implementation Plan: Expense Rectification (CRUD)

**Branch**: `006-expense-rectification` | **Date**: 2025-12-27 | **Spec**: [specs/006-expense-rectification/spec.md](../spec.md)
**Input**: Feature specification from `specs/006-expense-rectification/spec.md`

## Summary

This feature implements the "Update" and "Delete" parts of CRUD for expenses. It introduces an `ExpenseEditDrawer` (using Radix Vue / Shadcn Sheet) that allows users to modify any aspect of an existing expense, including upgrading simple expenses to itemized ones and correcting geographic locations. Deletion will be guarded by a confirmation dialog.

## Technical Context

**Language/Version**: TypeScript 5.4, Vue 3.4
**Primary Dependencies**: `radix-vue` (Sheet/Dialog), `lucide-vue-next` (Icons), `pinia` (State), `dexie` (Persistence)
**Storage**: IndexedDB via Dexie.js (`db.expenses.put`, `db.expenses.delete`)
**Testing**: Vitest (Unit tests for store actions)
**Target Platform**: Web (Responsive/Mobile-First)
**Project Type**: Web Application
**Performance Goals**: < 100ms for UI updates after DB write.
**Constraints**: Must maintain schema integrity (Amount sum check).

## Constitution Check

- [x] **I. Narrow and Precise Typing**: Use strictly typed interfaces for update payloads.
- [x] **II. Schema-Driven Development**: Reuse `ExpenseSchema` for validating updates.
- [x] **V. Component & Code Structure**: Shared `LedgerEntry` logic for itemization.
- [x] **VI. Component Decoupling**: Separate drawer UI from store logic.

## Project Structure

### Documentation (this feature)

```text
specs/006-expense-rectification/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── ledger/
│   │   ├── ExpenseEditDrawer.vue
│   │   └── DeleteConfirmation.vue
├── stores/
│   └── expenses.ts      # Add update/delete actions
```

**Structure Decision**: Standard Vue SFC structure.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --------- | ---------- | ------------------------------------ |
| N/A       |            |                                      |
