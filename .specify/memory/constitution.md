<!--
Sync Impact Report:
- Version Change: 0.2.0 -> 0.3.0
- Modified Principles:
  - None (New principle added)
- Added Sections:
  - VII. Lean & Pragmatic Dependencies: Defined "Build vs Buy" strategy focusing on bundle size and complexity.
- Templates Validated:
  - .specify/templates/plan-template.md: ✅ Compatible
  - .specify/templates/spec-template.md: ✅ Compatible
  - .specify/templates/tasks-template.md: ✅ Compatible
-->

> **Operating note (2026-12-19):** Execution is governed by `MAP.md` and `PROTOCOL.md`. The principles below still apply to code. The `specs/` folders and `.gemini/commands/speckit.*` are historical and must not be used to start new work.

# vue-expense-recorder Constitution

## Core Principles

### I. Narrow and Precise Typing

Narrow and precise typing for a very deterministic code. You hate seeing "any" or "unknown" in your codebase, preferring generics if necessary.

- **Zero-Any Mandate**: Refactor all stores and services to remove `any` usage.
- **Predictable Errors**: Define typed error unions for all core operations.
- **Typed Actions**: Store actions like `createExpense` and `readExpenses` MUST return strictly typed values or Result types.

### II. Schema-Driven Development

Schemas are refined as the single source of truth from which TS types and interfaces derive.

- **Authoritative Expense Schema**: A single schema defines: `id`, `userId`, `description`, `category` (strict enum), `currency` (strict codes), `amount`, optional `items` array, `datetime`, `location`, and audit fields.
- **Item Schema**: Items support sub-entries with `id`, `name`, `quantity`, `unitPrice`, `total`.
- **Integrity Rule**: If items exist, parent `amount` MUST equal the sum of item `total` values.
- **Atomic Schemas**: Every schema should be self-sufficient but atomic. Child objects (enums, etc.) are defined independently and referenced.

### III. Specs-Driven Development

Development is broken down into sprints that build features that enable user scenarios and bring them to life.

- **Scenario Focus**: Every feature must map directly to enabling a specific user scenario.

### IV. Strict Consistency & Quality

Strict and opinionated formatting and linting for maximum consistency and alignment with best practices and quality assurance.

- **Object Calisthenics**: Fully respect object calisthenics.
- **KISS and DRY**: Strictly avoid repeating yourself.
- **No Magic Values**: Never use magic numbers or strings, preferring top-defined constants.

### V. Component & Code Structure

- **Self-Sufficient Components**: Every component is self-sufficient within its own Single File Component (SFC).
- **Composables**: Any repeated code between components (exclusively JS/TS) should be moved to a composable.
- **Helpers**: Generic code (not Vue 3 specific) that is repeated often is a candidate for a helper.

### VI. Component Decoupling

- **Logic Extraction**: Extract complex UI logic (e.g., map integration) into composables that return reactive refs only.
- **Shared Utils**: Move formatting functions (currency, dates) into a shared utility module with clear JSDoc.
- **Purpose**: Decouple UI from business/display logic to promote reuse and maintainability.

### VII. Lean & Pragmatic Dependencies

Follow best practices when choosing between own helper function and code VS library imports. Always weigh robustness against bundle size.

- **Hybrid Approach**: Start with custom helpers or helpers already included in the third-party modules present in the project. Migrate to dedicated libraries only when complexity grows beyond scope.
- **Bundle Audit**: Audit bundle size regularly to ensure dependencies justify their weight.
- **Document Rationale**: Document the rationale for each library adoption to maintain architectural clarity and consistency.

## Architecture & Patterns

### Dependency Management

- **Version Awareness**: Religiously check the current version of each line in `package.json` and research their APIs before implementation.
- **Standard Library**: Prefer standard library or existing dependencies over adding new ones unless justified.

### Documentation & Clarity

- **JSDoc**: JSDoc is your friend for anything too complex and for all exported functions and variables.
- **Complexity Limits**: Avoid nested if-then blocks over 4 in depth. Prefer early returns.

## Workflow & Standards

### Implementation Discipline

- **Schema First**: Define schemas before writing implementation logic.
- **Linting Gates**: Code must pass strict linting and formatting checks before commit.

### Review Standards

- **Compliance**: All Pull Requests and Code Reviews must verify compliance with these principles.
- **Complexity**: Reject PRs with excessive nesting or undocumented complex logic.

## Governance

- **Supremacy**: This Constitution supersedes all other practice documents.
- **Amendments**: Changes to these principles require a documented amendment process.
- **Runtime Guidance**: Use `speckit` tools to align plans, specs, and tasks with these principles.

**Version**: 0.3.0 | **Ratified**: TODO | **Last Amended**: 2025-12-25
