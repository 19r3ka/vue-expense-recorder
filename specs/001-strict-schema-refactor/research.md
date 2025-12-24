# Research & Decisions: Strict Schema Refactor

**Feature**: Strict Schema Refactor
**Date**: 2025-12-23

## Decisions

### 1. Validation Library: Zod

- **Decision**: Use `zod` for all schema definitions and validation.
- **Rationale**: User explicitly requested Zod. It offers excellent TypeScript inference, composability, and runtime validation.
- **Impact**: Install `zod`. Replace any ad-hoc validation.

### 2. Local Database: Dexie.js

- **Decision**: Adopt `dexie` for IndexedDB interaction.
- **Rationale**: User explicitly requested Dexie.js for better TypeScript support and cleaner API.
- **Impact**: Install `dexie`. New store logic will build upon this.

### 3. UI Framework: Tailwind CSS + shadcn-vue (Abandon Vuetify)

- **Decision**: Completely replace Vuetify with Tailwind CSS and shadcn-vue.
- **Rationale**: Explicit user instruction to "abandon any use of vuetify". This ensures a modern, consistent, and lightweight UI stack without legacy framework overhead.
- **Impact**:
  - **Uninstall**: `vuetify`, `vite-plugin-vuetify`, `@mdi/font`.
  - **Install**: `tailwindcss`, `postcss`, `autoprefixer`, `shadcn-vue` and its dependencies (radix-vue, etc.), `lucide-vue-next` (standard icon set for shadcn).
  - **Migration**: Existing components (AppShell, Forms, Lists) must be rewritten to use Tailwind classes and shadcn components.

### 4. Code Quality & Hooks: ESLint, Prettier, Husky, JSCPD

- **Decision**: Enforce maximal code quality via strict config and git hooks.
- **Rationale**: Explicit user request for "pre and post commit hooks" to enforce quality, coverage, and duplication detection.
- **Impact**:
  - **Tools**: Install `husky`, `lint-staged`, `jscpd` (Copy/Paste Detector).
  - **Config**:
    - Update `.eslintrc.cjs` for strict type checking rules.
    - Configure `vitest` for coverage reporting (thresholds).
    - Configure `.jscpd.json` to fail on repeated code.
  - **Hooks**:
    - `pre-commit`: Run lint-staged (linting + formatting).
    - `pre-push` (or post-commit): Run tests with coverage and CPD check.

### 5. Testing Framework: Vitest

- **Decision**: Add `vitest` for unit testing with coverage.
- **Rationale**: Required for "test coverage" enforcement.
- **Impact**: Install `vitest`, `@vitest/coverage-v8`, `@vue/test-utils`.

## Alternatives Considered

- **Keep Vuetify**: Rejected due to explicit instruction to abandon it.
- **Standard Git Hooks**: Rejected in favor of `husky` for easier configuration and sharing within the team.

## Open Questions / Risks

- **Migration Effort**: Rewriting all UI components from Vuetify to Tailwind is significant. The plan tasks must account for this effort in the respective User Story phases (e.g., when touching ExpenseForm, rewrite it fully).
- **Icons**: Vuetify uses MDI. Shadcn typically uses Lucide. We will migrate to `lucide-vue-next` to match the new design system.
