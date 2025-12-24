# Quickstart: Itemized Expenses

**Goal**: Implement multi-item support in the expense creation flow.

## Prerequisites

- Node.js 20+
- `src/schemas/expense.schema.ts` updated with `items` and `total` refinements.

## Implementation Steps

### 1. Update the Store

Implemented actions in `src/stores/expenses.ts`:

- `updateExpense(expense)`: Updates expense and recalculates total if items exist (`amount = sum(items.total)`).
- `addExpenseItem(expenseId, item)`: Adds item and updates total/DB.
- `removeExpenseItem(expenseId, itemId)`: Removes item and updates total/DB.
- `calculateExpenseTotal(items)`: Helper function exported for use in UI.

### 2. Update the UI (SFC)

Used shadcn-vue `Table` components in `src/components/ExpenseFormNew.vue` and added:

- **Item Entry**: Table with Name, Qty, Price inputs.
- **Auto-Calculation**: Watcher updates `amount` when `items` change.
- **Read-Only Amount**: Disables manual amount entry when items are present.
- **Smart Description**: 'Magic Wand' button generates description from item names (e.g., "Milk, Bread, and 1 other").

### 3. Verify Integrity

Run unit tests to ensure calculation and validation logic:

```bash
npm run test:unit
```
