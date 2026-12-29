import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
import process from 'node:process'
import { openSyncDatabase } from './db.js'
import { readTokenFromFile } from './auth.js'
import { createSyncServer } from './server.js'

export function startSyncService(env = process.env) {
  const dbPath = env.SYNC_DB_PATH || '/srv/agent/state/path-c/sync.sqlite'
  if (dbPath !== ':memory:') mkdirSync(dirname(dbPath), { recursive: true })
  const db = openSyncDatabase(dbPath)
  const token = readTokenFromFile(env.SYNC_TOKEN_FILE)
  const host = env.SYNC_BIND_HOST || '127.0.0.1'
  const port = Number(env.SYNC_PORT || '8790')
  const server = createSyncServer({ db, token })
  server.listen(port, host, () => {
    console.log(`sync-service listening on ${host}:${port}`)
  })
  return { db, server }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startSyncService()
}
