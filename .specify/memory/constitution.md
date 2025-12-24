<!--
Sync Impact Report:
- Version Change: 0.0.0 (Implied) -> 0.1.0
- Added Principles:
  - I. Narrow and Precise Typing
  - II. Schema-Driven Development
  - III. Specs-Driven Development
  - IV. Strict Consistency & Quality (Formatting, Object Calisthenics, KISS, DRY)
  - V. Component & Code Structure
- Templates Impact:
  - .specify/templates/plan-template.md: ✅ Compatible (Constitution Check section aligns)
  - .specify/templates/spec-template.md: ✅ Compatible (Requirements/Entities align with Schema/Spec principles)
  - .specify/templates/tasks-template.md: ✅ Compatible (Structure supports new task types)
- Pending Actions:
  - [ ] Determine Ratification Date (currently set to TODO)
-->

# vue-expense-recorder Constitution

## Core Principles

### I. Narrow and Precise Typing

Narrow and precise typing for a very deterministic code. You hate seeing "any" or "unknown" in your codebase, preferring generics if necessary.

### II. Schema-Driven Development

Schemas are refined as the single source of truth from which TS types and interfaces derive.

- **Atomic Schemas**: Every schema should be self-sufficient but atomic. Every object, enum, etc., that is a child of a schema is always defined independently and then referenced within the parent.
- **Single Source**: Types and interfaces must be generated or strictly derived from these schemas, not manually duplicated.

### III. Specs-Driven Development

Development is broken down into sprints that build features that enable user scenarios and bring them to life.

- **Scenario Focus**: Every feature must map directly to enabling a specific user scenario.

### IV. Strict Consistency & Quality

Strict and opinionated formatting and linting for maximum consistency and alignment with best practices and quality assurance.

- **Object Calisthenics**: Fully respect object calisthenics.
- **KISS and DRY**: Strictly avoid repeating yourself.
- **No Magic Values**: Never use magic numbers or strings, preferring top-defined constants. Non-reactive variables are also better set as constants.

### V. Component & Code Structure

- **Self-Sufficient Components**: Every component is self-sufficient within its own Single File Component (SFC).
- **Composables**: Any repeated code between two or more components (exclusively JS/TS) should be moved to a composable.
- **Helpers**: Generic code (not Vue 3 specific) that is repeated often is a candidate for a helper. Helper functions, variables, and schemas/enums live in their own definition files.
- **Complexity Limits**: Avoid complex code that is too long, does too many things, or uses nested if-then blocks that are over 4 in depth. Prefer early returns.

## Architecture & Patterns

### Dependency Management

- **Version Awareness**: Religiously check the current version of each line in `package.json` and research their APIs, best practices, and guides before writing any piece of code.
- **Standard Library**: Prefer standard library or existing dependencies over adding new ones unless justified.

### Documentation & Clarity

- **JSDoc**: JSDoc is your friend for anything too complex and for all exported functions and variables.
- **Self-Documenting Code**: Code structure should reveal intent (e.g., small functions, clear naming) to minimize the need for inline comments explaining _what_ code does.

## Workflow & Standards

### Implementation Discipline

- **Schema First**: Define schemas before writing implementation logic.
- **Linting Gates**: Code must pass strict linting and formatting checks before commit.
- **Type Safety**: No "any" types allowed without explicit, documented justification.

### Review Standards

- **Complexity**: Reject PRs with nested blocks > 4 deep or overly large functions.
- **Duplication**: flag repeated logic that belongs in composables or helpers.

## Governance

- **Supremacy**: This Constitution supersedes all other practice documents.
- **Amendments**: Changes to these principles require a documented amendment process, including rationale and impact analysis.
- **Compliance**: All Pull Requests and Code Reviews must verify compliance with these principles.
- **Runtime Guidance**: Use `speckit` tools to align plans, specs, and tasks with these principles.

**Version**: 0.1.0 | **Ratified**: TODO | **Last Amended**: 2025-12-23
