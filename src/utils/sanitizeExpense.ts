import {
  ExpenseSchema,
  type Expense,
  CategorySchema,
  type Category
} from '@/schemas/expense.schema'
import { DEFAULT_CATEGORY } from '@/data/categories'

export const sanitizeExpense = (data: unknown): Expense => {
  const result = ExpenseSchema.safeParse(data)
  if (result.success) {
    return result.data
  }

  // Attempt to recover if it's just a category/currency issue
  if (typeof data === 'object' && data !== null) {
    const partial = data as Record<string, unknown>
    const amount = typeof partial.amount === 'number' ? partial.amount : 0
    const description =
      (typeof partial.description === 'string' ? partial.description : '') || 'Legacy Expense'
    const category = CategorySchema.safeParse(partial.category).success
      ? partial.category
      : DEFAULT_CATEGORY

    // Backfill items for legacy data
    let items = [] as Expense['items']
    if (Array.isArray(partial.items) && partial.items.length > 0) {
      // rough validation/cast could happen here, but we rely on Schema for strictness.
      // If schema failed, items might be invalid. We try to keep them if they look ok, or regenerate.
      // For now, if schema failed, we might want to regenerate items from total if items were the cause?
      // Simplest migration: If items missing or invalid, create 1 item from total.
      items = partial.items as Expense['items']
    }

    // Fabricates a line item for legacy records without items; B1 replaces this with schema v4 migration.
    if (!items || items.length === 0) {
      items = [
        {
          id: crypto.randomUUID(),
          description: description,
          category: (CategorySchema.safeParse(category).success
            ? category
            : DEFAULT_CATEGORY) as Category,
          quantity: 1,
          unitPrice: amount,
          total: amount
        }
      ]
    }

    return {
      ...partial,
      id: (typeof partial.id === 'string' ? partial.id : '') || crypto.randomUUID(),
      userId: (typeof partial.userId === 'string' ? partial.userId : '') || 'system',
      description,
      amount,
      currency:
        typeof partial.currency === 'string' && partial.currency.length === 3
          ? partial.currency.toUpperCase()
          : 'USD',
      category,
      date: (typeof partial.date === 'string' ? partial.date : '') || new Date().toISOString(),
      items,
      receiptImageId:
        typeof partial.receiptImageId === 'string' ? partial.receiptImageId : undefined,
      createdAt:
        (typeof partial.createdAt === 'string' ? partial.createdAt : '') ||
        new Date().toISOString(),
      updatedAt:
        (typeof partial.updatedAt === 'string' ? partial.updatedAt : '') || new Date().toISOString()
    } as Expense
  }

  throw new Error('Unrecoverable expense data')
}
