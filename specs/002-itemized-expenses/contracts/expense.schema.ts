import { z } from 'zod'

export const ExpenseItemSchema = z
  .object({
    id: z.uuid(), // Using non-deprecated z.uuid()
    name: z.string().min(1, 'Item name is required'),
    quantity: z.number().min(0),
    unitPrice: z.number().min(0),
    total: z.number().min(0)
  })
  .refine((data) => Math.abs(data.quantity * data.unitPrice - data.total) < 0.01, {
    message: 'Item total must equal quantity * unitPrice',
    path: ['total']
  })

export const ExpenseSchema = z
  .object({
    id: z.uuid(), // Using non-deprecated z.uuid()
    userId: z.string().min(1),
    description: z.string().min(1, 'Description is required'),
    amount: z.number().min(0),
    currency: z.string().length(3),
    category: z.string(),
    date: z.datetime(), // Using non-deprecated z.datetime()
    items: z.array(ExpenseItemSchema).optional(),
    location: z
      .object({
        latitude: z.number(),
        longitude: z.number(),
        label: z.string()
      })
      .optional(),
    createdAt: z.datetime(),
    updatedAt: z.datetime()
  })
  .refine(
    (data) => {
      if (data.items && data.items.length > 0) {
        const sum = data.items.reduce((acc, item) => acc + item.total, 0)
        return Math.abs(sum - data.amount) < 0.01
      }
      return true
    },
    {
      message: 'Expense amount must equal sum of item totals',
      path: ['amount']
    }
  )

export type ExpenseItem = z.infer<typeof ExpenseItemSchema>
export type Expense = z.infer<typeof ExpenseSchema>
