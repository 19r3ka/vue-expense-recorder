import { readFileSync } from 'node:fs'

export function readTokenFromFile(filePath) {
  if (!filePath) throw new Error('SYNC_TOKEN_FILE is required')
  const token = readFileSync(filePath, 'utf8').trim()
  if (!token) throw new Error('sync token file is empty')
  return token
}

export function isAuthorized(header, expectedToken) {
  if (typeof header !== 'string') return false
  const prefix = 'Bearer '
  if (!header.startsWith(prefix)) return false
  return header.slice(prefix.length) === expectedToken
}
