import { describe, expect, it, afterEach } from 'vitest'
import { writeFileSync, unlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { openSyncDatabase } from './db.js'
import { ingestEvents } from './ingest.js'
import { readTokenFromFile } from './auth.js'
import { createSyncServer } from './server.js'

const cleanup = []
afterEach(async () => {
  for (const fn of cleanup.splice(0).reverse()) await fn()
})

function event(overrides = {}) {
  return {
    event_id: randomUUID(),
    device_id: 'device-a',
    entity_type: 'expense',
    entity_id: randomUUID(),
    entity_version: 1,
    op: 'upsert',
    payload: { id: randomUUID(), amount_original: 1000, currency: 'XOF' },
    schema_version: 5,
    schema_hash: 'unit-hash-1',
    created_at: '2026-12-29T17:00:00.000Z',
    ...overrides
  }
}

async function startServer(db, token) {
  const logs = []
  const server = createSyncServer({ db, token, logger: { log: (line) => logs.push(line) } })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  cleanup.push(() => new Promise((resolve) => server.close(resolve)))
  const address = server.address()
  return { base: `http://127.0.0.1:${address.port}`, logs }
}

describe('C4 sync-service', () => {
  it('creates SQLite schema from scratch', () => {
    const db = openSyncDatabase()
    cleanup.push(async () => db.close())
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()
    const names = tables.map((t) => t.name)
    expect(names).toEqual(
      expect.arrayContaining(['devices', 'events', 'entity_versions', 'conflicts'])
    )
  })

  it('reads bearer token from a file outside repo paths and rejects auth/validation', async () => {
    const token = randomUUID()
    const tokenFile = join(tmpdir(), `sync-token-${randomUUID()}`)
    writeFileSync(tokenFile, `${token}\n`)
    cleanup.push(async () => unlinkSync(tokenFile))
    expect(readTokenFromFile(tokenFile)).toBe(token)

    const db = openSyncDatabase()
    cleanup.push(async () => db.close())
    const { base } = await startServer(db, token)

    const noAuth = await fetch(`${base}/events`, {
      method: 'POST',
      body: JSON.stringify({ events: [event()] })
    })
    expect(noAuth.status).toBe(401)

    const badAuth = await fetch(`${base}/events`, {
      method: 'POST',
      headers: { authorization: 'Bearer wrong-token' },
      body: JSON.stringify({ events: [event()] })
    })
    expect(badAuth.status).toBe(401)

    const auth = { authorization: `Bearer ${token}`, 'content-type': 'application/json' }
    const malformed = await fetch(`${base}/events`, {
      method: 'POST',
      headers: auth,
      body: '{oops'
    })
    expect(malformed.status).toBe(400)

    const unsupported = await fetch(`${base}/events`, {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ events: [event({ schema_version: 6 })] })
    })
    expect(unsupported.status).toBe(200)
    const unsupportedBody = await unsupported.json()
    expect(unsupportedBody.results[0].status).toBe('rejected')
    expect(unsupportedBody.results[0].reason).toContain('schema_version')
    expect(db.prepare('SELECT COUNT(*) AS count FROM events').get().count).toBe(0)

    const positive = await fetch(`${base}/events`, {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ events: [] })
    })
    expect(positive.status).toBe(200)
    expect((await positive.json()).results).toEqual([])
  })

  it('ingests idempotently and keeps one event row on replay', () => {
    const db = openSyncDatabase()
    cleanup.push(async () => db.close())
    const e = event()
    const first = ingestEvents(db, [e])
    const replay = ingestEvents(db, [e])
    expect(first[0]).toMatchObject({ status: 'accepted', seq: 1 })
    expect(replay[0]).toMatchObject({ status: 'accepted', seq: 1, duplicate: true })
    expect(db.prepare('SELECT COUNT(*) AS count FROM events').get().count).toBe(1)
    expect(db.prepare('SELECT COUNT(*) AS count FROM devices').get().count).toBe(1)
    expect(db.prepare('SELECT COUNT(*) AS count FROM entity_versions').get().count).toBe(1)
  })

  it('healthz returns only status/schema_version and logs contain no token', async () => {
    const token = randomUUID()
    const db = openSyncDatabase()
    cleanup.push(async () => db.close())
    const { base, logs } = await startServer(db, token)
    const res = await fetch(`${base}/healthz`)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ status: 'ok', schema_version: 5 })

    await fetch(`${base}/events`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: JSON.stringify({ events: [event()] })
    })
    expect(logs.join('\n')).not.toContain(token)
  })
})
