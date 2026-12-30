import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
import process from 'node:process'
import { DatabaseSync, backup } from 'node:sqlite'

export function snapshotCounts(databasePath) {
  const db = new DatabaseSync(databasePath, { readOnly: true })
  try {
    const tables = ['devices', 'events', 'entity_versions', 'conflicts']
    const counts = {}
    for (const table of tables) {
      const row = db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get()
      counts[table] = Number(row.count)
    }
    const tombstones = db
      .prepare("SELECT COUNT(*) AS count FROM events WHERE op = 'tombstone'")
      .get()
    counts.tombstones = Number(tombstones.count)
    const integrity = db.prepare('PRAGMA integrity_check').get()
    return { integrity: integrity.integrity_check, counts }
  } finally {
    db.close()
  }
}

export async function createSnapshot(sourcePath, destinationPath) {
  if (!sourcePath || !destinationPath)
    throw new Error('sourcePath and destinationPath are required')
  mkdirSync(dirname(destinationPath), { recursive: true })
  const source = new DatabaseSync(sourcePath)
  try {
    await backup(source, destinationPath)
  } finally {
    source.close()
  }
  const verified = snapshotCounts(destinationPath)
  if (verified.integrity !== 'ok') {
    throw new Error(`snapshot integrity_check failed: ${verified.integrity}`)
  }
  return { snapshotPath: destinationPath, ...verified }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  const dbIndex = args.indexOf('--db')
  const outIndex = args.indexOf('--out')
  const dbPath = dbIndex >= 0 ? args[dbIndex + 1] : process.env.SYNC_DB_PATH
  const outPath = outIndex >= 0 ? args[outIndex + 1] : undefined
  createSnapshot(dbPath, outPath)
    .then((result) => console.log(JSON.stringify(result, null, 2)))
    .catch((error) => {
      console.error(error instanceof Error ? error.message : String(error))
      process.exitCode = 1
    })
}
