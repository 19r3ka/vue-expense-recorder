import Dexie, { type Table } from 'dexie'
import type { Expense } from '../schemas/expense.schema'

export class ExpenseDatabase extends Dexie {
  expenses!: Table<Expense, string> // id is string (UUID)

  constructor() {
    super('ExpenseDatabase')
    this.version(1).stores({
      expenses: '&id, date, category, updatedAt' // Primary key and indices
    })
  }
}

export const db = new ExpenseDatabase()
