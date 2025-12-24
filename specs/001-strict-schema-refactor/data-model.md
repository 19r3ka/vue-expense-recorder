# Data Model: Strict Schema Refactor

**Status**: Draft
**Source**: `specs/001-strict-schema-refactor/spec.md`

## Entities

### Expense

The core unit of financial tracking.

| Field         | Type                          | Required | Description                                                                     |
| ------------- | ----------------------------- | -------- | ------------------------------------------------------------------------------- |
| `id`          | `string` (UUID)               | Yes      | Unique identifier.                                                              |
| `userId`      | `string`                      | Yes      | Owner of the expense.                                                           |
| `description` | `string`                      | Yes      | Brief explanation.                                                              |
| `amount`      | `number`                      | Yes      | Total cost. Must be >= 0.                                                       |
| `currency`    | `CurrencyCode` (String Union) | Yes      | ISO 4217 code (e.g., 'USD', 'XOF'). Validated against legacy `currencies.json`. |
| `category`    | `Category` (Enum)             | Yes      | Classification (e.g., 'Food', 'Transport').                                     |
| `date`        | `string` (ISO 8601)           | Yes      | When the expense occurred.                                                      |
| `items`       | `ExpenseItem[]`               | No       | Optional breakdown.                                                             |
| `location`    | `Location`                    | No       | Where it happened.                                                              |
| `createdAt`   | `string` (ISO 8601)           | Yes      | Audit field.                                                                    |
| `updatedAt`   | `string` (ISO 8601)           | Yes      | Audit field.                                                                    |

**Validation Rules**:

- `amount` must be non-negative.
- If `items` is present and non-empty: `amount` must equal sum of `item.total` (within floating point epsilon).
- `currency` must be a valid key from `currencies.json`.
- `category` must be a valid `Category` enum value.

### ExpenseItem

A line item within an expense.

| Field       | Type            | Required | Description             |
| ----------- | --------------- | -------- | ----------------------- |
| `id`        | `string` (UUID) | Yes      | Unique identifier.      |
| `name`      | `string`        | Yes      | Item name.              |
| `quantity`  | `number`        | Yes      | Count (>= 0).           |
| `unitPrice` | `number`        | Yes      | Price per unit (>= 0).  |
| `total`     | `number`        | Yes      | `quantity * unitPrice`. |

**Validation Rules**:

- `quantity`, `unitPrice`, `total` must be non-negative.
- `total` must equal `quantity * unitPrice`.

### Location

Geospatial context.

| Field       | Type     | Required | Description                                   |
| ----------- | -------- | -------- | --------------------------------------------- |
| `latitude`  | `number` | Yes      | -90 to 90.                                    |
| `longitude` | `number` | Yes      | -180 to 180.                                  |
| `label`     | `string` | Yes      | Cached address. Empty string `""` if unknown. |

### Enums & Constants

#### Category (Strict Enum)

Matches `src/data/categories.ts`:

- `Clothing`
- `Entertainment`
- `Food`
- `GiftDonation`
- `HealthPersonalCare`
- `HouseholdSupply`
- `Housing`
- `Personal`
- `Transportation`
- `Utilities`
- `Other` (Fallback for legacy data migration only, if needed)

#### CurrencyCode

Derived dynamically from `src/data/currencies.json` keys.
Example values: `XOF`, `USD`, `EUR`, `GBP`, `CAD`, `AUD`, etc.

## State & Storage

**Storage Engine**: Dexie.js (IndexedDB)
**Store Name**: `expenses`
**Indices**:

- `id` (Primary Key)
- `date` (Index for querying history)
- `category` (Index for filtering)
