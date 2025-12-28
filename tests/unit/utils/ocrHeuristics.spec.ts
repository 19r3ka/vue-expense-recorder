import { describe, it, expect } from 'vitest'
import { parseOCRText } from '@/utils/ocrHeuristics'

describe('ocrHeuristics Improvements', () => {
  it('detects XAF currency from CFA word boundary', () => {
    const text = 'TOTAL A PAYER CFA : 10 475.00'
    const result = parseOCRText(text)
    expect(result.currency).toBe('XAF')
    expect(result.amount).toBe(10475.0)
  })

  it('handles space as thousand separator in CFA receipts', () => {
    const text = 'TOTAL 1 250 000.00'
    const result = parseOCRText(text)
    expect(result.amount).toBe(1250000.0)
  })

  it('detects merchant from first two lines', () => {
    const text = 'BOULANGERIE DU PARC\n123 AVENUE DE GAULLE\nDate: 27.12.2025'
    const result = parseOCRText(text)
    expect(result.merchant).toBe('BOULANGERIE DU PARC - 123 AVENUE DE GAULLE')
  })

  it('extracts line items with quantity patterns (3 pc X 500.00)', () => {
    const text = 'Pain Baguette 3 pc X 500.00 1500.00'
    const result = parseOCRText(text)
    const item = result.lineItems?.[0]
    expect(item?.description).toBe('Pain Baguette')
    expect(item?.quantity).toBe(3)
    expect(item?.unitPrice).toBe(500.0)
    expect(item?.totalPrice).toBe(1500.0)
  })

  it('extracts simple description + price line items', () => {
    const text = 'Coca Cola 1.5L 1200.00'
    const result = parseOCRText(text)
    const item = result.lineItems?.[0]
    expect(item?.description).toBe('Coca Cola 1.5L')
    expect(item?.totalPrice).toBe(1200.0)
  })

  it('parses datetime with time (HH:mm)', () => {
    const text = 'Date: 27.12.2025 Heure: 14:30'
    const result = parseOCRText(text)
    expect(result.datetime).toContain('2025-12-27T14:30')
  })
})
