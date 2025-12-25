# Implementation Plan: Granular Ledger Data Layer

**Branch**: `003-granular-ledger` | **Date**: 2025-12-25 | **Spec**: [specs/003-granular-ledger/spec.md](../spec.md)
**Input**: Feature specification from `/specs/003-granular-ledger/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Implement a granular data model supporting itemized expenses with strict Zod validation (sum integrity) and sophisticated "Scrooge Index" financial health scoring. The system will feature an auto-categorization engine using a weighted-majority heuristic and a "Pro-Tool" UI using Headless UI components for keyboard-first interactions, adhering to strict metric units and tabular number formatting.

## Technical Context

**Language/Version**: TypeScript 5.4, Vue 3.4
**Primary Dependencies**: Dexie.js (Storage), Zod (Validation), Pinia (State), Tailwind CSS (Styling), Radix Vue (UI), @headlessui/vue (Pro-Tool UI).
**Storage**: IndexedDB (via Dexie.js)
**Testing**: Vitest, Vue Test Utils
**Target Platform**: Modern Web (Mobile First / PWA)
**Project Type**: Single Project (Vue SPA)
**Performance Goals**: Scrooge Index calc < 200ms; Auto-cat < 50ms.
**Constraints**:

- **Validation**: Strict Zod refinement for `sum(items) == total`.
- **UI**: `font-mono`, `tabular-nums`, `pb-safe`.
- **Logic**: Weighted-majority heuristic for categorization.
- **Dependencies**: No Vuetify. Use Headless UI for specific "Pro-Tool" interactions.
  **Scale/Scope**: Support thousands of transactions; local-first.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

- [x] **Narrow and Precise Typing**: strict Zod schemas defined for Transactions and Items.
- [x] **Schema-Driven Development**: Schema is the SOT for all validation and types.
- [x] **Component Decoupling**: Scoring logic extracted to `useScroogeIndex` composable.
- [x] **Lean Dependencies**: Headless UI added per user requirement for specific "Pro-Tool" UX (distinct from Shadcn/Radix coverage).
- [x] **Strict Consistency**: Object Calisthenics and KISS applied to scoring algorithms.

## Project Structure

### Documentation (this feature)

```text
specs/003-granular-ledger/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   └── expense.schema.ts
└── tasks.md             # Phase 2 output
```

### Source Code (repository root)

```text
src/
├── components/
│   └── ledger/
│       ├── LedgerEntry.vue        # Headless UI "Pro-Tool" inputs
│       └── LedgerList.vue         # Virtualized/Optimized list
├── composables/
│   ├── useScroogeIndex.ts         # Scoring logic
│   └── useAutoCategorization.ts   # Weighted-majority heuristic
├── schemas/
│   └── expense.schema.ts          # Updated with items & Zod refinements
└── stores/
    └── expenses.ts                # Updated actions
```

**Structure Decision**: Standard Vue structure, grouping feature-specific components in `ledger/` and core logic in composables.

## Complexity Tracking

| Violation                | Why Needed                                  | Simpler Alternative Rejected Because                                              |
| ------------------------ | ------------------------------------------- | --------------------------------------------------------------------------------- |
| Adding `@headlessui/vue` | User requirement for "Pro-Tool" interaction | User explicitly rejected purely Shadcn/Radix for this specific interaction style. |
