# Data Model

## Entities

### 1. ReceiptImage

Physical storage of the image data. Separated to keep the Expense index light.

| Field       | Type            | Description                       |
| ----------- | --------------- | --------------------------------- |
| `id`        | `string` (UUID) | Primary Key                       |
| `blob`      | `Blob`          | The binary image data (WebP/JPEG) |
| `mimeType`  | `string`        | e.g., "image/webp"                |
| `size`      | `number`        | Size in bytes                     |
| `createdAt` | `string` (ISO)  | Upload timestamp                  |

**Indexes**: `id`

### 2. Expense (Extension)

Existing entity with a new foreign key.

| Field            | Type                           | Description        |
| ---------------- | ------------------------------ | ------------------ |
| ...              | ...                            | Existing fields    |
| `receiptImageId` | `string` (UUID) \| `undefined` | FK to ReceiptImage |

**Validation**:

- Optional field.
- If present, must reference a valid `ReceiptImage`.

### 3. DraftReceipt

Temporary holding pen for "Quick Capture" workflow or background OCR processing.

| Field            | Type                               | Description                             |
| ---------------- | ---------------------------------- | --------------------------------------- |
| `id`             | `string` (UUID)                    | Primary Key                             |
| `receiptImageId` | `string` (UUID)                    | FK to ReceiptImage                      |
| `status`         | `'scanning' \| 'ready' \| 'error'` | Processing status                       |
| `ocrData`        | `OCRResult` (JSON)                 | Extracted data (amount, date, merchant) |
| `createdAt`      | `string` (ISO)                     | Creation timestamp                      |

**Indexes**: `createdAt` (for sorting pending queue)

## Domain Types (TypeScript)

```typescript
// Shared Types

export interface ReceiptImage {
  id: string
  blob: Blob
  mimeType: string
  size: number
  createdAt: string
}

export interface OCRResult {
  amount?: number
  date?: string // ISO date
  merchant?: string
  confidence: number
  rawText?: string
}

export type DraftStatus = 'scanning' | 'ready' | 'error'

export interface DraftReceipt {
  id: string
  receiptImageId: string
  status: DraftStatus
  ocrData?: OCRResult
  createdAt: string
}
```

## Database Schema (Dexie)

```typescript
// db/dexie.ts schema definition update
export const schema = {
  // ... existing schemas
  receipts: 'id', // Only needs primary key access mostly
  drafts: 'id, createdAt' // Needs sorting by date
}
```

## Lifecycle & Integrity

### Cascade Delete

1. **Expense Deletion**:

   - When an `Expense` is deleted via the store action:
   - Check if `receiptImageId` exists.
   - If yes, `db.receipts.delete(id)`.

2. **Draft Promotion**:

   - When a `DraftReceipt` is converted to an `Expense`:
   - Create new `Expense` with `receiptImageId` from the draft.
   - Delete `DraftReceipt` record.
   - (The `ReceiptImage` remains, now linked to the Expense).

3. **Draft Deletion**:
   - If a `DraftReceipt` is discarded:
   - Delete the `DraftReceipt`.
   - Delete the associated `ReceiptImage`.
