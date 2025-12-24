# Research & Decisions: Itemized Expenses

**Feature**: Itemized Expense Logging
**Date**: 2025-12-23

## Decisions

### 1. Schema Filename Convention

- **Decision**: Rename `src/schemas/expense.ts` to `src/schemas/expense.schema.ts`.
- **Rationale**: Explicit user request in the prompt implies a preferred naming convention (`*.schema.ts`).
- **Impact**: Need to update imports in `stores/expenses.ts` and other consumers.

### 2. State Management (Pinia + Zod)

- **Decision**: Use a dedicated action `syncTotal()` in the Pinia store that recalculates the parent `amount` whenever `items` change.
- **Rationale**: Ensures the "Header-Line Item" consistency. Validation should run on save, but calculation should be reactive.
- **Impact**: The Store will handle the "business logic" of the sum, while Zod ensures the final state is valid before persistence.

### 3. Zod Syntax Compliance

- **Decision**: Strictly avoid deprecated Zod methods. Use `z.uuid()` instead of `z.string().uuid()`. Use updated date definitions (e.g., `z.datetime()` if applicable or coerced dates).
- **Rationale**: User explicit instruction to use modern Zod syntax found in version 4.x (as per `package.json`).
- **Impact**: Schema definitions in `src/schemas/expense.schema.ts` will follow this strict requirement.

### 4. UI Component Structure

- **Decision**: Implement the itemized form as a self-sufficient SFC `ExpenseFormNew.vue` using shadcn-vue primitives (Table, Input, Button).
- **Rationale**: Follows project principle of self-sufficient SFCs and direct user request.
- **Impact**: Heavy use of Tailwind for the items table.

## Alternatives Considered

- **Watchers in Component**: Rejected. Logic belongs in the Store action `syncTotal()` for testability and integrity.

## Open Questions / Risks

- **Zod v4 API**: Since `package.json` specifies `"zod": "^4.2.1"`, we must verify the exact syntax for all types to avoid compilation errors.
