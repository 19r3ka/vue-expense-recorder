import { z } from 'zod'

// Note: In actual implementation, these values will be imported from src/data/categories.ts
// and src/data/currencies.json. Here we define the shape for the contract.

export const CategoryEnum = z.enum([
  'Clothing',
  'Entertainment',
  'Food',
  'GiftDonation',
  'HealthPersonalCare',
  'HouseholdSupply',
  'Housing',
  'Personal',
  'Transportation',
  'Utilities'
])

// Currency codes will be validated against the keys of the JSON file at runtime.
// For the contract, we accept a string that matches the ISO code pattern (3 uppercase letters).
export const CurrencyCodeSchema = z
  .string()
  .length(3)
  .regex(/^[A-Z]{3}$/)

export const LocationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  label: z.string()
})

export const ExpenseItemSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string().min(1),
    quantity: z.number().nonnegative(),
    unitPrice: z.number().nonnegative(),
    total: z.number().nonnegative()
  })
  .refine(
    (data) => {
      // Integrity check: total == quantity * unitPrice
      // Using a small epsilon for floating point comparison if needed,
      // but strict equality is preferred for currency math if possible.
      return Math.abs(data.total - data.quantity * data.unitPrice) < 0.01
    },
    {
      message: 'Item total must equal quantity * unitPrice'
    }
  )

export const ExpenseSchema = z
  .object({
    id: z.string().uuid(),
    userId: z.string().min(1),
    description: z.string().min(1),
    amount: z.number().nonnegative(),
    currency: CurrencyCodeSchema,
    category: CategoryEnum,
    date: z.string().datetime(), // ISO 8601
    items: z.array(ExpenseItemSchema).optional(),
    location: LocationSchema.optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime()
  })
  .refine(
    (data) => {
      if (data.items && data.items.length > 0) {
        const itemsTotal = data.items.reduce((sum, item) => sum + item.total, 0)
        return Math.abs(data.amount - itemsTotal) < 0.01
      }
      return true
    },
    {
      message: 'Expense amount must equal the sum of item totals'
    }
  )

export type Category = z.infer<typeof CategoryEnum>
export type Location = z.infer<typeof LocationSchema>
export type ExpenseItem = z.infer<typeof ExpenseItemSchema>
export type Expense = z.infer<typeof ExpenseSchema>
