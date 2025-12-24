import { z } from 'zod'

// Define a type-safe way to access the new iso.datetime() function if it's not in the standard types
const zodIso = (z as unknown as { iso: { datetime: () => z.ZodType<string> } }).iso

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
export type CurrencyCode = string // Using string as base, but validated by schema

export const LocationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  label: z.string().default('')
})

export type Location = z.infer<typeof LocationSchema>

export const ExpenseItemSchema = z
  .object({
    id: z.uuid(),
    name: z.string().min(1, 'Item name is required'),
    quantity: z.number().min(0),
    unitPrice: z.number().min(0),
    total: z.number().min(0)
  })
  .refine(
    (data) => {
      // Floating point check optional here, but good for sanity
      return Math.abs(data.quantity * data.unitPrice - data.total) < 0.01
    },
    {
      message: 'Total must equal quantity * unitPrice',
      path: ['total']
    }
  )

export type ExpenseItem = z.infer<typeof ExpenseItemSchema>

export const ExpenseSchema = z
  .object({
    id: z.uuid(),
    userId: z.string().min(1),
    description: z.string().min(1, 'Description is required'),
    amount: z.number().min(0),
    currency: CurrencyCodeSchema,
    category: CategorySchema,
    date: zodIso.datetime(), // ISO 8601
    items: z.array(ExpenseItemSchema).optional(),
    location: LocationSchema.optional(),
    createdAt: zodIso.datetime(),
    updatedAt: zodIso.datetime()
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
      message: 'Expense amount must equal sum of items',
      path: ['amount']
    }
  )

export type Expense = z.infer<typeof ExpenseSchema>
