import Dexie, { type Table } from 'dexie'
import type { Expense, Budget } from '../schemas/expense.schema'

export class ExpenseDatabase extends Dexie {
  expenses!: Table<Expense, string> // id is string (UUID)
  budgets!: Table<Budget, string>

  constructor() {
    super('ExpenseDatabase')
    this.version(1).stores({
      expenses: '&id, date, category, updatedAt' // Primary key and indices
    })

    this.version(2).stores({
      budgets: '&id, categoryId, period'
    })
  }
}

export const db = new ExpenseDatabase()
