import { describe, it, expect } from 'vitest'
import { createValidationError, createDatabaseError } from '@/errors/AppErrors'

describe('AppErrors', () => {
  it('creates a validation error', () => {
    const err = createValidationError('Invalid field', 'amount')
    expect(err.type).toBe('validation')
    expect(err.message).toBe('Invalid field')
    expect(err.field).toBe('amount')
  })

  it('creates a database error', () => {
    const cause = new Error('Low level error')
    const err = createDatabaseError('DB failure', 'write', cause)
    expect(err.type).toBe('database')
    expect(err.operation).toBe('write')
    expect(err.message).toBe('DB failure')
    expect(err.cause).toBe(cause)
  })
})
