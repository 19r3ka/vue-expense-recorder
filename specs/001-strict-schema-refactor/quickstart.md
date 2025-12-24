# Quickstart: Strict Schema Refactor

**Goal**: Use the new strictly typed `Expense` schema and Dexie.js store.

## Prerequisites

- Node.js 20+
- Dependencies installed: `npm install` (ensures `zod`, `dexie`, `tailwindcss` are present)

## Usage

### 1. Using the Expense Schema

Import the schema and types from `src/schemas/expense.ts` (to be created):

```typescript
import { ExpenseSchema, type Expense } from '@/schemas/expense';

const rawData = { ... };

// Parse and validate
try {
  const expense = ExpenseSchema.parse(rawData);
  // 'expense' is now strictly typed as Expense
} catch (e) {
  // Handle ZodError
}
```

### 2. Interacting with the Store

Use the new `useExpenseStore` (to be refactored):

```typescript
import { useExpenseStore } from '@/stores/expenses'

const store = useExpenseStore()

// Create Expense (returns Result<Expense, AppError>)
const result = await store.createExpense(newExpenseData)

if (result.ok) {
  console.log('Saved:', result.value)
} else {
  console.error('Error:', result.error.message) // Typed error
}
```

### 3. Adding New Categories

- Edit `src/data/categories.ts` to add the new enum value.
- The Zod schema in `src/schemas/expense.ts` automatically imports this enum, so it stays in sync.

### 4. Running Tests

```bash
npm run test:unit
```
