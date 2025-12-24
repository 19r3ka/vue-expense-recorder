# Implementation Plan: Itemized Expense Logging

**Branch**: `002-itemized-expenses` | **Date**: 2025-12-23 | **Spec**: [specs/002-itemized-expenses/spec.md](../spec.md)
**Input**: Feature specification from `/specs/002-itemized-expenses/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Implement itemized expense logging using a Header-ExpenseItem pattern. This involves updating the UI to support adding/removing items, auto-calculating totals, and generating smart descriptions. The `Expense` schema will be the single source of truth, enforced by Zod. State management will be handled by Pinia, ensuring strict type safety and data integrity between ExpenseItems and the parent expense.

## Technical Context

**Language/Version**: TypeScript 5.4, Vue 3.5
**Primary Dependencies**: Zod, Dexie.js, Pinia, Tailwind CSS, shadcn-vue
**Storage**: IndexedDB (via Dexie.js)
**Testing**: Vitest (Unit)
**Target Platform**: Web (Offline-first PWA capability)
**Project Type**: Single Page Application (Vue 3)
**Performance Goals**: Instant total recalculation (<16ms)
**Constraints**:

- Strict type safety (no `any`)
- Schema-driven validation (Zod)
- Self-sufficient SFCs
- Offline-first

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

- **I. Narrow and Precise Typing**: Using Zod schema as the single source of truth for types. ✅
- **II. Schema-Driven Development**: UI and State derived from `ExpenseSchema`. ✅
- **III. Specs-Driven Development**: Plan matches User Stories in Spec. ✅
- **IV. Strict Consistency & Quality**: Enforced via ESLint/Prettier and strict TS config. ✅
- **V. Component & Code Structure**: Itemized form will be a self-contained SFC. ✅

## Project Structure

### Documentation (this feature)

```text
specs/002-itemized-expenses/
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
├── schemas/
│   └── expense.ts       # Existing Zod schema (Source of Truth)
├── stores/
│   └── expenses.ts      # Updated Store with sync action
├── components/
│   ├── ExpenseFormNew.vue # Updated SFC with itemized logic
│   └── ui/              # shadcn-vue primitives (Table, Button, Input)
└── ...
```

**Structure Decision**: Enhancing existing structure. Using `src/schemas/expense.ts` as the schema file (matches user request for "expense.schema.ts" conceptually, keeping existing filename for consistency).

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --------- | ---------- | ------------------------------------ |
| N/A       |            |                                      |
