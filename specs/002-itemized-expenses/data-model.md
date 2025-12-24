# Data Model: Itemized Expenses

**Status**: Draft
**Source**: `specs/002-itemized-expenses/spec.md`

## Entities

### Expense (Updated)

The parent entity representing the overall transaction.

| Field         | Type            | Required | Description                                                 |
| ------------- | --------------- | -------- | ----------------------------------------------------------- |
| `items`       | `ExpenseItem[]` | No       | List of individual line items.                              |
| `amount`      | `number`        | Yes      | Grand total. If items exist, MUST equal `sum(items.total)`. |
| `description` | `string`        | Yes      | User summary or auto-generated from item names.             |

**Validation Rules**:

- `amount` must match the sum of all `ExpenseItem.total` values if the `items` array is not empty.
- If `items` is empty, `amount` is a manual entry.

### ExpenseItem (New)

A line item within an expense.

| Field       | Type            | Required | Description                         |
| ----------- | --------------- | -------- | ----------------------------------- |
| `id`        | `string` (UUID) | Yes      | Unique identifier for the item.     |
| `name`      | `string`        | Yes      | Name of the item (e.g., "Milk").    |
| `quantity`  | `number`        | Yes      | Default: 1. Must be >= 0.           |
| `unitPrice` | `number`        | Yes      | Cost per single unit. Must be >= 0. |
| `total`     | `number`        | Yes      | Derived: `quantity * unitPrice`.    |

**Validation Rules**:

- `total` must be exactly `quantity * unitPrice`.

## Relationships

- **Expense (1) <---> (0..N) ExpenseItem**: An expense can have zero or many items. Items are owned by the expense (Composition).

## State Transitions (Pinia Actions)

- `addExpenseItem(expenseId, itemData)`: Appends to items list.
- `removeExpenseItem(expenseId, itemId)`: Removes item and triggers `syncTotal()`.
- `updateExpenseItem(expenseId, itemId, updates)`: Updates fields and triggers `syncTotal()`.
- `syncTotal()`: Recalculates `Expense.amount` based on current items.
