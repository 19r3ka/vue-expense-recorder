import Dexie, { type Table } from 'dexie'
import type { Expense, Budget } from '../schemas/expense.schema'
import type { PlaceV4, RateV4 } from '@/schemas/expense.v4.schema'
import { migrateExpenseV3 } from '@/db/migrations/v3ToV4'

import type { ReceiptImageMetadata, DraftReceipt } from '../schemas/receipt.schema'

export type StoredExpense = Partial<Expense> & { id: string; [key: string]: unknown }

export class ExpenseDatabase extends Dexie {
  expenses!: Table<StoredExpense, string>
  budgets!: Table<Budget, string>
  receipts!: Table<ReceiptImageMetadata & { blob: Blob }, string>
  drafts!: Table<DraftReceipt, string>
  places!: Table<PlaceV4, string>
  rates!: Table<RateV4, string>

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

    this.version(4)
      .stores({
        expenses: '&id, occurred_on, deleted_at, category',
        places: '&id',
        rates: '&[currency+date], currency, date'
      })
      .upgrade(async (tx) => {
        await tx
          .table<StoredExpense, string>('expenses')
          .toCollection()
          .modify((record) => {
            Object.assign(record, migrateExpenseV3(record))
          })
      })
  }
}

export const db = new ExpenseDatabase()
