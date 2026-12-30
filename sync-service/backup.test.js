import { describe, expect, it, afterEach } from 'vitest'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openSyncDatabase } from './db.js'
import { createSnapshot, snapshotCounts } from './snapshot.js'
import { restoreSnapshot } from './restore.js'

const cleanup = []
afterEach(async () => {
  for (const fn of cleanup.splice(0).reverse()) await fn()
})

function fileHash(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

describe('C7.1/C7.3 snapshot and restore scripts', () => {
  it('creates an online snapshot with integrity ok and leaves live db unchanged', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'c7-backup-'))
    cleanup.push(async () => rmSync(dir, { recursive: true, force: true }))
    const livePath = join(dir, 'live.sqlite')
    const snapshotPath = join(dir, 'snapshot.sqlite')

    const db = openSyncDatabase(livePath)
    db.prepare('INSERT INTO devices (id, first_seen_at, last_seen_at) VALUES (?, ?, ?)').run(
      'dev-1',
      '2026-12-29T00:00:00.000Z',
      '2026-12-29T00:00:00.000Z'
    )
    db.prepare(
      `INSERT INTO events (event_id, device_id, entity_type, entity_id, entity_version, op, payload, schema_version, schema_hash, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      'evt-1',
      'dev-1',
      'expense',
      'exp-1',
      1,
      'upsert',
      '{"id":"exp-1"}',
      5,
      'hash',
      '2026-12-29T00:00:00.000Z'
    )
    db.prepare(
      `INSERT INTO events (event_id, device_id, entity_type, entity_id, entity_version, op, payload, schema_version, schema_hash, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      'evt-2',
      'dev-1',
      'expense',
      'exp-1',
      2,
      'tombstone',
      null,
      5,
      'hash2',
      '2026-12-29T00:01:00.000Z'
    )
    db.close()

    const before = fileHash(livePath)
    const result = await createSnapshot(livePath, snapshotPath)
    expect(result.integrity).toBe('ok')
    expect(result.counts).toMatchObject({ devices: 1, events: 2, tombstones: 1 })
    expect(fileHash(livePath)).toBe(before)
    expect(snapshotCounts(snapshotPath).integrity).toBe('ok')
  })

  it('restores into a temporary directory without touching the live replica', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'c7-restore-'))
    cleanup.push(async () => rmSync(dir, { recursive: true, force: true }))
    const livePath = join(dir, 'live.sqlite')
    const snapshotPath = join(dir, 'snapshot.sqlite')
    const db = openSyncDatabase(livePath)
    db.prepare('INSERT INTO devices (id, first_seen_at, last_seen_at) VALUES (?, ?, ?)').run(
      'dev-1',
      'x',
      'x'
    )
    db.close()
    await createSnapshot(livePath, snapshotPath)
    const before = fileHash(livePath)

    const restored = await restoreSnapshot(snapshotPath, { tempRoot: dir })
    cleanup.push(async () => rmSync(restored.restoreDir, { recursive: true, force: true }))
    expect(restored.databasePath.startsWith(restored.restoreDir)).toBe(true)
    expect(restored.databasePath).not.toBe(livePath)
    expect(restored.integrity).toBe('ok')
    expect(restored.counts.devices).toBe(1)
    expect(fileHash(livePath)).toBe(before)
  })
})
