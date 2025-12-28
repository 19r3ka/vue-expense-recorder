import Dexie, { type Table } from 'dexie'
import type { Expense, Budget } from '../schemas/expense.schema'

import type { ReceiptImageMetadata, DraftReceipt } from '../schemas/receipt.schema'

export class ExpenseDatabase extends Dexie {
  expenses!: Table<Expense, string> // id is string (UUID)
  budgets!: Table<Budget, string>
  receipts!: Table<ReceiptImageMetadata & { blob: Blob }, string>
  drafts!: Table<DraftReceipt, string>

  constructor() {
    super('ExpenseDatabase')
    this.version(1).stores({
      expenses: '&id, date, category, updatedAt' // Primary key and indices
    })

    this.version(2).stores({
      budgets: '&id, categoryId, period'
    })

    this.version(3).stores({
      receipts: '&id', // Only accessed by ID
      drafts: '&id, createdAt' // Sorted by date
    })
  }
}

export const db = new ExpenseDatabase()
