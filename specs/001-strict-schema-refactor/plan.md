# Implementation Plan: Strict Schema Refactor

**Branch**: `001-strict-schema-refactor` | **Date**: 2025-12-23 | **Spec**: [specs/001-strict-schema-refactor/spec.md](../spec.md)
**Input**: Feature specification from `/specs/001-strict-schema-refactor/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Refactor the application to enforce strict typing (Zod), centralize schemas, and replace the legacy UI/DB stack. This involves a complete migration from Vuetify to Tailwind/shadcn-vue, adopting Dexie.js for storage, and implementing a rigorous code quality pipeline (Husky, Linting, CPD, Coverage).

## Technical Context

**Language/Version**: TypeScript 5.4, Vue 3.4
**Primary Dependencies**:

- **Validation**: Zod
- **Storage**: Dexie.js
- **State**: Pinia
- **UI**: Tailwind CSS, shadcn-vue, Lucide Icons (Replacing Vuetify, MDI)
- **Quality**: ESLint, Prettier, Husky, lint-staged, jscpd, Vitest (with coverage)
  **Testing**: Vitest (Unit) with enforced coverage thresholds
  **Target Platform**: Web (Offline-first PWA capability)
  **Project Type**: Single Page Application (Vue 3)
  **Performance Goals**: Instant offline access, lightweight UI (removed Vuetify bloat)
  **Constraints**:
- **Abandon Vuetify**: No legacy UI dependencies allowed.
- **Strict Quality**: Pre/post commit hooks must enforce linting, formatting, coverage, and duplication limits.
- **Strict Typing**: No `any`.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

- **I. Narrow and Precise Typing**: Plan explicitly targets removing `any` and using Zod schemas. ✅
- **II. Schema-Driven Development**: Zod schemas will be the single source of truth. ✅
- **III. Specs-Driven Development**: Plan is based on detailed spec. ✅
- **IV. Strict Consistency & Quality**: Enforced via new Husky hooks (Lint, Prettier, CPD). ✅
- **V. Component & Code Structure**: Complete UI rewrite enforces SFC self-sufficiency and composition. ✅

## Project Structure

### Documentation (this feature)

```text
specs/001-strict-schema-refactor/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
└── tasks.md             # Phase 2 output
```

### Source Code (repository root)

```text
.husky/                  # NEW: Git hooks
src/
├── schemas/             # NEW: Zod schemas
├── stores/
│   └── expenses.ts      # Refactored store
├── composables/
│   └── useGeolocationMap.ts
├── utils/
│   └── formatters.ts
├── components/
│   ├── ui/              # NEW: shadcn-vue primitives
│   ├── ExpenseFormNew.vue # Rewritten in Tailwind
│   └── ...
└── ...
```

**Structure Decision**: Standard Vue 3 structure with `components/ui` for shadcn. removal of Vuetify plugins/config.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --------- | ---------- | ------------------------------------ |
| N/A       |            |                                      |
