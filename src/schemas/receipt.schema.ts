import { z } from 'zod'

// --- Receipt Image Entity ---
// Note: The actual Blob is not validated by Zod directly as it lives in IndexedDB,
// but we validate the metadata structure.

export const ReceiptImageMetadataSchema = z.object({
  id: z.string().uuid(),
  mimeType: z.string().regex(/^image\/(jpeg|png|webp)$/, 'Unsupported image format'),
  size: z.number().int().positive(),
  createdAt: z.string().datetime()
})

export type ReceiptImageMetadata = z.infer<typeof ReceiptImageMetadataSchema>

// --- OCR Results ---

export const ReceiptItemSchema = z.object({
  description: z.string().min(1),
  quantity: z.number().default(1),
  unitPrice: z.number().optional(),
  totalPrice: z.number()
})

export type ReceiptItem = z.infer<typeof ReceiptItemSchema>

export const OCRResultSchema = z.object({
  items: z.array(ReceiptItemSchema).optional(),
  amount: z.number().nonnegative().optional(),
  currency: z.string().length(3).optional(),
  date: z.string().datetime().optional(), // ISO date only
  datetime: z.string().optional(), // ISO datetime
  merchant: z.string().optional(),
  lineItems: z
    .array(
      z.object({
        description: z.string(),
        quantity: z.number().default(1),
        unitPrice: z.number().optional(),
        totalPrice: z.number()
      })
    )
    .optional(),
  confidence: z.number().min(0).max(100),
  rawText: z.string().optional()
})

export type OCRResult = z.infer<typeof OCRResultSchema>

// --- Draft Receipt Entity ---

export const DraftStatusSchema = z.enum(['scanning', 'ready', 'error'])

export const DraftReceiptSchema = z.object({
  id: z.string().uuid(),
  receiptImageId: z.string().uuid(),
  status: DraftStatusSchema,
  ocrData: OCRResultSchema.optional(),
  createdAt: z.string().datetime()
})

export type DraftReceipt = z.infer<typeof DraftReceiptSchema>

// --- Expense Extension Interface ---
// This is a partial schema to be merged with the main ExpenseSchema
export const ExpenseReceiptExtension = z.object({
  receiptImageId: z.string().uuid().optional()
})
