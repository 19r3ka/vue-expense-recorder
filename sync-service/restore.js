import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import process from 'node:process'
import { DatabaseSync, backup } from 'node:sqlite'
import { snapshotCounts } from './snapshot.js'

export async function restoreSnapshot(snapshotPath, options = {}) {
  if (!snapshotPath) throw new Error('snapshotPath is required')
  const tempRoot = options.tempRoot || tmpdir()
  const restoreDir = mkdtempSync(join(tempRoot, 'vue-expense-restore-'))
  const databasePath = join(restoreDir, 'sync.sqlite')
  const snapshot = new DatabaseSync(snapshotPath, { readOnly: true })
  try {
    await backup(snapshot, databasePath)
  } finally {
    snapshot.close()
  }
  const verified = snapshotCounts(databasePath)
  if (verified.integrity !== 'ok') {
    throw new Error(`restored database integrity_check failed: ${verified.integrity}`)
  }
  return { restoreDir, databasePath, ...verified }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  const snapshotIndex = args.indexOf('--snapshot')
  const snapshotPath = snapshotIndex >= 0 ? args[snapshotIndex + 1] : undefined
  restoreSnapshot(snapshotPath)
    .then((result) => console.log(JSON.stringify(result, null, 2)))
    .catch((error) => {
      console.error(error instanceof Error ? error.message : String(error))
      process.exitCode = 1
    })
}
