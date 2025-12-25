import { z } from 'zod'

// Helper to access custom ISO datetime if needed, or use string().datetime()
const zodIso =
  (z as unknown as { iso: { datetime: () => z.ZodType<string> } }).iso ||
  (() => z.string().datetime())

// --- Enums & Constants ---

export const CategorySchema = z.enum([
  'Clothing',
  'Entertainment',
  'Food',
  'GiftDonation',
  'HealthPersonalCare',
  'HouseholdSupply',
  'Housing',
  'Personal',
  'Transportation',
  'Utilities',
  'Other'
])
export type Category = z.infer<typeof CategorySchema>

export const CurrencyCodeSchema = z
  .string()
  .length(3)
  .transform((val) => val.toUpperCase())

// --- Sub-Entities ---

export const LocationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  label: z.string().default('')
})

export const ExpenseItemSchema = z
  .object({
    id: z.string().uuid(),
    description: z.string().min(1, 'Description is required'),
    category: CategorySchema,
    quantity: z.number().min(0).default(1),
    unitPrice: z.number().min(0),
    total: z.number().min(0)
  })
  .refine(
    (data) => {
      // Integrity check: total ~= quantity * unitPrice
      return Math.abs(data.quantity * data.unitPrice - data.total) < 0.01
    },
    {
      message: 'Item total must equal quantity * unitPrice',
      path: ['total']
    }
  )

export type ExpenseItem = z.infer<typeof ExpenseItemSchema>

// --- Main Entities ---

export const ExpenseSchema = z
  .object({
    id: z.string().uuid(),
    userId: z.string().min(1),
    // Derived or User-Specified Main Description
    description: z.string().min(1, 'Description is required'),
    amount: z.number().min(0),
    currency: CurrencyCodeSchema,
    // Derived Main Category (Weighted Majority)
    category: CategorySchema,
    date: zodIso(),
    items: z.array(ExpenseItemSchema).min(1, 'At least one line item is required'),
    location: LocationSchema.optional(),
    merchant: z.string().optional(),
    createdAt: zodIso(),
    updatedAt: zodIso()
  })
  .refine(
    (data) => {
      // Integrity check: amount ~= sum(items.total)
      const itemSum = data.items.reduce((sum, item) => sum + item.total, 0)
      return Math.abs(data.amount - itemSum) < 0.01
    },
    {
      message: 'Transaction amount must equal sum of line items',
      path: ['amount']
    }
  )

export type Expense = z.infer<typeof ExpenseSchema>

// --- Budget Entity ---

export const BudgetPeriodSchema = z.enum(['MONTHLY']) // MVP: Monthly only

export const BudgetSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().min(1),
  categoryId: CategorySchema.nullable(), // Null = Global Budget
  limit: z.number().positive(),
  period: BudgetPeriodSchema.default('MONTHLY'),
  createdAt: zodIso(),
  updatedAt: zodIso()
})

export type Budget = z.infer<typeof BudgetSchema>
