# Data Model: Granular Ledger

## Entities

### Transaction (Expense)

_Root entity representing a financial event._

| Field        | Type        | Required | Description                                |
| :----------- | :---------- | :------- | :----------------------------------------- |
| `id`         | UUID        | Yes      | Unique identifier                          |
| `date`       | ISO Date    | Yes      | Transaction date                           |
| `amount`     | Number      | Yes      | Total amount (must equal sum of items)     |
| `currency`   | ISO Code    | Yes      | Currency (e.g., 'USD')                     |
| `merchant`   | String      | No       | Store/Merchant name (New field)            |
| `items`      | Array<Item> | Yes      | List of line items (Min 1 for consistency) |
| `categoryId` | Category    | No       | **Derived** from items (Weighted Majority) |
| `location`   | Location    | No       | GPS coordinates                            |
| `createdAt`  | ISO Date    | Yes      | Audit                                      |
| `updatedAt`  | ISO Date    | Yes      | Audit                                      |

### TransactionItem

_Granular line item within a transaction._

| Field         | Type     | Required | Description                     |
| :------------ | :------- | :------- | :------------------------------ |
| `id`          | UUID     | Yes      | Unique identifier               |
| `description` | String   | Yes      | Item name/desc                  |
| `amount`      | Number   | Yes      | Cost of this item               |
| `quantity`    | Number   | Yes      | Default 1                       |
| `unitPrice`   | Number   | Yes      | Helper for amount calc          |
| `category`    | Category | Yes      | Specific category for this item |

### Budget

_Spending limit for scoring._

| Field        | Type     | Required | Description            |
| :----------- | :------- | :------- | :--------------------- |
| `id`         | UUID     | Yes      | Unique identifier      |
| `categoryId` | Category | No       | Null for Global Budget |
| `limit`      | Number   | Yes      | Spending cap           |
| `period`     | Enum     | Yes      | 'MONTHLY'              |

## Validation Rules (Zod)

1.  **Sum Integrity**: `Transaction.amount` MUST strictly equal `sum(Transaction.items.map(i => i.total))` within 2 decimal places.
2.  **Item Logic**: `Item.total` SHOULD equal `Item.quantity * Item.unitPrice`.
3.  **Positive Values**: Amounts must be positive (Refunds handled via distinct type or negative convention? Assuming Expense Recorder = Cost > 0. Income is separate or negative. Current schema implies Cost > 0).

## Categorization Logic

- **Category Type**: `CategoryMetadata` maps each `Category` enum to `type: 'ESSENTIAL' | 'DISCRETIONARY'`.
