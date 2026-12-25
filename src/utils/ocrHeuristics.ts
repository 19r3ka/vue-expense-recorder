import type { OCRResult } from '@/schemas/receipt.schema'

/**
 * Enhanced heuristic parsing for OCR text
 * Handles CFA currencies, thousand separators, and complex line items.
 */
export function parseOCRText(text: string): OCRResult {
  const result: OCRResult = {
    confidence: 0,
    rawText: text,
    lineItems: []
  }

  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0)

  // 1. Merchant Detection (First 2 significant lines)
  // Look for lines that aren't dates or generic labels
  const merchantLines = lines
    .filter((l) => {
      const isDate = /(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})/i.test(l)
      const isGeneric = /^(?:Date|Heure|Ticket|N[°o]|Tel|Siren|Siret)/i.test(l)
      return l.length > 3 && !isDate && !isGeneric
    })
    .slice(0, 2)
  if (merchantLines.length > 0) {
    result.merchant = merchantLines.join(' - ').substring(0, 100)
  }

  // 2. Currency Detection
  const currencyPatterns = [
    { regex: /FCFA|F\s?CFA/i, code: 'XOF' },
    { regex: /\bCFA\b|Total\s+CFA/i, code: 'XAF' },
    { regex: /\$|USD/i, code: 'USD' },
    { regex: /€|EUR/i, code: 'EUR' },
    { regex: /£|GBP/i, code: 'GBP' }
  ]

  for (const p of currencyPatterns) {
    if (p.regex.test(text)) {
      result.currency = p.code
      break
    }
  }

  // 3. Amount Extraction
  const cleanNumeric = (val: string): number => {
    // Standardize: "1 250 000.00" -> "1250000.00"
    // Remove all whitespace
    let cleaned = val.replace(/\s/g, '')

    // Handle currency suffixes if they slipped into the match
    cleaned = cleaned.replace(/[^\d.,-]/g, '')

    // Logic:
    // If there's both . and , -> last one is decimal separator
    // If there's only one type of separator:
    //   If it's more than 3 digits from the end, it's a thousand separator.
    //   If it's exactly 2 or 1 digits from the end, it's likely a decimal (e.g. .50 or .5)
    //   BUT if it's 3 digits from the end, it's ambiguous (e.g. 1.000 could be 1 or 1000).
    //   In CFA context, 1.000 is almost always 1000.

    const lastComma = cleaned.lastIndexOf(',')
    const lastDot = cleaned.lastIndexOf('.')

    if (lastComma > lastDot) {
      // Comma is likely decimal (European/French style)
      cleaned = cleaned.replace(/\./g, '').replace(',', '.')
    } else if (lastDot > lastComma) {
      // Dot is likely decimal (US style)
      cleaned = cleaned.replace(/,/g, '')
    } else if (lastComma !== -1) {
      // Only commas
      const parts = cleaned.split(',')
      if (parts[parts.length - 1].length === 3) {
        cleaned = cleaned.replace(/,/g, '') // Thousand separator
      } else {
        cleaned = cleaned.replace(',', '.') // Decimal
      }
    } else if (lastDot !== -1) {
      // Only dots
      const parts = cleaned.split('.')
      if (parts[parts.length - 1].length === 3) {
        cleaned = cleaned.replace(/\./g, '') // Thousand separator
      }
    }

    const num = parseFloat(cleaned)
    return isNaN(num) ? 0 : num
  }

  // Improved Total Regex
  const totalRegex = /(?:TOTAL|AMOUNT|AMT|NET|A\s+PAYER)(?:\s+CFA|\s+FCFA)?[:\s]+([\d\s,.]+)/i
  const totalMatch = text.match(totalRegex)

  if (totalMatch) {
    const rawValue = totalMatch[1].trim()
    // Split by multiple spaces or newlines to avoid picking up subsequent text
    const firstPart = rawValue.split(/\s{2,}|\n/)[0]
    result.amount = cleanNumeric(firstPart)
  }

  // Fallback if totalMatch fails or is 0
  if (!result.amount) {
    // Look for potential price blocks: digits with optional spaces/dots/commas
    // Matches: 1 250, 1.250.000, 12.50, etc.
    const priceCandidates = text.match(/\d+[\d\s.,]*\d/g)
    if (priceCandidates) {
      const parsed = priceCandidates
        .map((n) => cleanNumeric(n))
        .filter((n) => n > 0 && n < 100000000) // Sanity check
      if (parsed.length > 0) {
        result.amount = Math.max(...parsed)
      }
    }
  }

  // 4. Date & Time Parsing
  const datePattern = /(\d{4}[-/]\d{2}[-/]\d{2})|(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})/
  const timePattern = /(\d{1,2})[:hH](\d{2})(?:[:sS](\d{2}))?/

  const dMatch = text.match(datePattern)
  const tMatch = text.match(timePattern)

  if (dMatch) {
    let dateStr = dMatch[0].replace(/\./g, '-')
    const parts = dateStr.split('-')
    if (parts[0].length <= 2 && parts[2]?.length === 4) {
      dateStr = `${parts[2]}-${parts[1]}-${parts[0]}`
    }

    try {
      const d = new Date(dateStr)
      if (!isNaN(d.getTime())) {
        result.date = d.toISOString().split('T')[0] + 'T00:00:00.000Z'
        if (tMatch) {
          d.setHours(parseInt(tMatch[1]), parseInt(tMatch[2]), tMatch[3] ? parseInt(tMatch[3]) : 0)
          result.datetime = d.toISOString()
        } else {
          result.datetime = result.date
        }
      }
    } catch (e) {
      console.error(e)
    }
  }

  // 5. Line Item Extraction
  lines.forEach((line) => {
    const skipPatterns =
      /(?:TOTAL|SUBTOTAL|TVA|TAX|CASH|CHANGE|MERCI|THANK|STORE|SLIP|STAFF|REGISTER|TRANS|CONSULTANT|Espèce)/i
    if (skipPatterns.test(line)) return

    // Pattern B: Quantity with x or *
    // "Coca Cola   2 x 50.00  100.00" or "Bread 2 * 500 1000" or "Item 3 pc X 500 1500"
    const qtyMatch = line.match(
      /^(.+?)\s+(\d+(?:[.,]\d+)?)\s*(?:[a-zA-Z]{1,4})?\s*[xX*]\s*(\d+[\d\s.,]*)\s+(\d+[\d\s.,]*)$/
    )
    if (qtyMatch) {
      const desc = qtyMatch[1].trim()
      const qty = parseFloat(qtyMatch[2].replace(',', '.'))
      const unit = cleanNumeric(qtyMatch[3])
      const total = qtyMatch[4] ? cleanNumeric(qtyMatch[4]) : qty * unit

      if (!result.lineItems) result.lineItems = []
      result.lineItems.push({
        description: desc,
        quantity: qty,
        unitPrice: unit,
        totalPrice: total
      })
      return
    }

    // Pattern A: Simple [Desc] [Price]
    // Require at least 2 chars for description and a number-like sequence at the end
    // Supports: "Item name   1250", "Item name   1.250", "Item name   12.50"
    const priceMatch = line.match(/^(.{2,}?)\s+(\d+[\d\s.,]*)$/)
    if (priceMatch) {
      const desc = priceMatch[1].trim()
      const priceStr = priceMatch[2].trim()

      // Basic heuristic: ignore lines that match common non-items
      const isTotalLine = /(?:TOTAL|A\s+PAYER|NET|TAX|TVA|CASH|RENDU|SUM|TOTALITY)/i.test(desc)

      // Ensure the price part actually has digits
      if (desc.length >= 2 && !isTotalLine && /\d/.test(priceStr)) {
        if (!result.lineItems) result.lineItems = []
        result.lineItems.push({
          description: desc,
          totalPrice: cleanNumeric(priceStr),
          quantity: 1
        })
      }
    }
  })

  return result
}

import { CATEGORIES, type Category } from '@/data/categories'
const VALID_OCR_CATEGORIES = new Set<string>(CATEGORIES)
export function isValidOcrCategory(label: string): boolean {
  return VALID_OCR_CATEGORIES.has(label)
}
export function applyOcrCategory(
  userSelected: Category | null | undefined,
  ocrLabel: string
): Category | null {
  if (userSelected) return userSelected
  return isValidOcrCategory(ocrLabel) ? (ocrLabel as Category) : null
}
