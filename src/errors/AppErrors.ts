export type AppErrorType = 'validation' | 'database' | 'network' | 'unknown'

export interface BaseError {
  type: AppErrorType
  message: string
  cause?: unknown
}

export interface ValidationError extends BaseError {
  type: 'validation'
  field?: string
}

export interface IndexedDBError extends BaseError {
  type: 'database'
  operation: 'read' | 'write' | 'delete'
}

export type AppError = ValidationError | IndexedDBError | BaseError

export const createValidationError = (
  message: string,
  field?: string,
  cause?: unknown
): ValidationError => ({
  type: 'validation',
  message,
  field,
  cause
})

export const createDatabaseError = (
  message: string,
  operation: 'read' | 'write' | 'delete',
  cause?: unknown
): IndexedDBError => ({
  type: 'database',
  message,
  operation,
  cause
})
