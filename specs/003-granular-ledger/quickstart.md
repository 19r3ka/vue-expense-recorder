# Quickstart: Granular Ledger

## 1. Creating a Granular Transaction

To create a transaction with itemized data:

```typescript
import { ExpenseSchema } from '@/schemas/expense.schema'
import { v4 as uuid } from 'uuid'

const newItem = {
  id: uuid(),
  description: 'Milk',
  category: 'Food',
  quantity: 2,
  unitPrice: 2.5,
  total: 5.0
}

const transaction = {
  id: uuid(),
  userId: 'user-1',
  description: 'Grocery Run',
  amount: 5.0,
  currency: 'USD',
  category: 'Food', // Derived
  date: new Date().toISOString(),
  items: [newItem],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
}

// Validate
const result = ExpenseSchema.safeParse(transaction)
if (result.success) {
  // Save to Dexie
} else {
  console.error(result.error)
}
```

## 2. Using the Scrooge Index

The score is calculated reactively based on current budget state.

```typescript
import { useScroogeIndex } from '@/composables/useScroogeIndex'

const { score, velocityScore, disciplineScore, qualityScore } = useScroogeIndex()

// Display
console.log(`Financial Health: ${score.value} / 100`)
```

## 3. Defining a Budget

Required for scoring.

```typescript
// Global Budget ($2000/month)
const globalBudget = {
  id: uuid(),
  userId: 'user-1',
  categoryId: null,
  limit: 2000,
  period: 'MONTHLY'
}

// Category Budget ($500 for Food)
const foodBudget = {
  id: uuid(),
  userId: 'user-1',
  categoryId: 'Food',
  limit: 500,
  period: 'MONTHLY'
}
```
