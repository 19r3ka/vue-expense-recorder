# Sync protocol (Path C — draft v2 for C2.3 approval)

Status: revised after C2.3 review. No production sync code may start before owner approval.

## 1. Topology and guarantees

**Selected topology: multi-writer phone clients pushing to a central append-only Pi log.** The Pi is the durable replica and never authors entity events. Phones remain the source of truth and work offline without the Pi. Phones push their outbox and pull events after their cursor; the Pi replica converges all phone installs.

- Transport is HTTPS through `tailscale serve` on the Pi MagicDNS name. No public Pi API and no plain HTTP.
- Phone clients win over the replica: the Pi never invents entity versions or overwrites a phone snapshot.
- Multiple phones are concurrent writers. Concurrent edits use **Lamport clocks per entity** plus the deterministic total order `(entity_version, device_id)`; the higher tuple wins. `device_id` is part of every event and every comparison.
- **LWW, not merge/consensus:** `(entity_version, device_id)` is an explicit Last-Write-Wins tie-break, not conflict-free merge. Two offline phones that both edit v3 emit v4; the higher `device_id` UUID wins and the lower UUID's edit is archived in `conflicts`, not applied. This LWW-by-device_id trade-off is accepted for Path C.
- Sync and geocoding outages never block local entry. Only events and backups leave the phone.
- Path C schema/event version is `5`.

## 2. Event envelope

```ts
type SyncEvent = {
  event_id: string // UUID v4; idempotency key
  device_id: string // stable UUID per install
  entity_type: 'expense' | 'place' | 'rate'
  entity_id: string // UUID for expense/place; canonical rate key for rate
  entity_version: number // Lamport version at event creation
  op: 'upsert' | 'tombstone'
  payload: ExpenseV5 | PlaceV5 | RateV5 | null // typed entity snapshot; null for tombstone
  schema_version: 5
  schema_hash: string // SHA-256 over canonical event body (excludes event_id/device_id? see below)
  created_at: string // ISO-8601 UTC event creation time
  seq?: number // assigned by Pi on durable ingestion; omitted/ignored on push
}
```

### Field definitions

| Field            | Definition                                                                                                                                                     | Example                           |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| `event_id`       | UUID v4 generated once when outbox row is created; never regenerated on retry.                                                                                 | `9b2e...`                         |
| `device_id`      | Stable UUID created once in phone `device` table.                                                                                                              | `4c1a...`                         |
| `entity_type`    | `expense`, `place`, or `rate`.                                                                                                                                 | `expense`                         |
| `entity_id`      | Expense/place UUID. Rate key is `${currency}:${date}` with uppercase ISO-4217 currency and canonical UTC calendar date `YYYY-MM-DD`.                           | `11111111-...` / `EUR:2026-01-15` |
| `entity_version` | Lamport integer: local mutation sets `max(local_version, max_seen_version) + 1`; starts at 1.                                                                  | `3`                               |
| `op`             | `upsert` or `tombstone`.                                                                                                                                       | `upsert`                          |
| `payload`        | Typed full entity snapshot for upsert; `null` for tombstone. Unknown fields are stripped by schema validation.                                                 | `{...ExpenseV5}`                  |
| `schema_version` | Must be `5`; unsupported versions are rejected.                                                                                                                | `5`                               |
| `schema_hash`    | SHA-256 hex of canonical JSON of `{entity_type, entity_id, entity_version, op, payload, schema_version, created_at}`. Used for idempotency-conflict detection. | `a1b2...`                         |
| `created_at`     | ISO-8601 UTC timestamp generated on phone.                                                                                                                     | `2026-12-29T17:00:00.000Z`        |
| `seq`            | Pi-assigned monotonically increasing ingestion sequence, used by pull cursor. Never required from phone.                                                       | `42`                              |

Rate identity is canonicalized to uppercase currency + UTC date; invalid or non-UTC dates are rejected rather than normalized silently.

### Examples

Create expense:

```json
{
  "event_id": "9b2e6b2e-1111-4111-8111-111111111111",
  "device_id": "4c1a1111-2222-4222-8222-222222222222",
  "entity_type": "expense",
  "entity_id": "11111111-1111-4111-8111-111111111111",
  "entity_version": 1,
  "op": "upsert",
  "payload": {
    "id": "11111111-1111-4111-8111-111111111111",
    "version": 1,
    "occurred_on": "2026-01-15",
    "amount_original": 1500,
    "currency": "XOF",
    "category": "Food",
    "deleted_at": null
  },
  "schema_version": 5,
  "schema_hash": "a1b2c3...",
  "created_at": "2026-12-29T17:00:00.000Z"
}
```

Delete expense:

```json
{
  "event_id": "9b2e6b2e-3333-4333-8333-333333333333",
  "device_id": "4c1a1111-2222-4222-8222-222222222222",
  "entity_type": "expense",
  "entity_id": "11111111-1111-4111-8111-111111111111",
  "entity_version": 2,
  "op": "tombstone",
  "payload": null,
  "schema_version": 5,
  "schema_hash": "d4e5f6...",
  "created_at": "2026-12-29T17:01:00.000Z"
}
```

## 3. Phone storage (Dexie v5 additions)

```ts
// outbox:    event_id (pk), status: 'pending' | 'sent' | 'acked' | 'failed',
//            attempts, last_error, created_at, sent_at, acked_at
// conflicts: id (pk), entity_type, entity_id, loser_payload,
//            winner_version, winner_device_id, archived_at
// device:    id (pk), created_at, sync_token?  // token entered by owner; never localStorage
// sync_meta: key (pk), value
//            keys: pull_cursor, applied_seq, last_success_at, conflicts_overflow
```

- Entity mutation and outbox append occur atomically in one Dexie transaction. A local write without its event is invalid (G2).
- Outbox transitions: `pending → sent → acked`; any push/ack rejection moves to `failed` with `last_error`; explicit retry moves `failed → pending` with the same `event_id`.
- Crash recovery: on startup, any `sent` row with no durable ack is treated as retryable pending work and re-sent with the same `event_id`. A `pending` row not yet dispatched is also sent. No retry generates a new event.
- `pull_cursor` is the last server `seq` fetched; `applied_seq` is the highest contiguous server `seq` applied. Both are updated only inside the apply transaction (§8).

## 4. Idempotency and schema-hash checks

- `event_id` is the idempotency key on phone and Pi.
- Pi inserts `event_id` and updates the entity/conflict inside one SQLite transaction. A replay with the same `event_id` and same `schema_hash` returns success without inserting a second event or changing state.
- A replay with the same `event_id` but different `schema_hash` or payload is rejected as an idempotency conflict; the existing row is not overwritten.
- `schema_hash` mismatch on a new event also rejects validation before any write.
- A lost ack is safe to retry because the `event_id` and `schema_hash` are unchanged.

## 5. Per-entity versioning, clocks, and ordering

- `entity_version` is a per-entity Lamport clock. On mutation: `version = max(local_entity.version, max_seen_version_for_entity) + 1`; max_seen is updated on every received event even if stale.
- Winner comparison for competing snapshots is deterministic total order `(entity_version, device_id)`; higher tuple wins. `event_id` is not used as a tie-break for different devices.
- Same `(entity_version, device_id)` with different payloads is a protocol violation on a single serial writer; Pi/phone quarantines the duplicate in `failed`/conflict report and does not overwrite.
- Events for an entity are applied in Pi `seq` order on pull. A lower-version event arriving after a higher version is stale: never overwrite, never resurrect. Stale events remain in the append-only Pi event log; the phone does not create a conflict-archive row for a mere superseded intermediate version.
- The outbox preserves per-entity creation order.

## 6. Ack semantics and partial batches

- Pi acks only after durable SQLite commit. Batch response is per-event: `{event_id, status: accepted|rejected, seq?, reason?}`.
- Each accepted event is durable even if another event in the same batch is rejected. Rejected events do not roll back accepted events.
- Phone applies each ack independently inside a Dexie transaction: accepted → `acked` with acked_at, rejected → `failed` with last_error/reason; ack processing is idempotent if repeated.
- A timeout/network error before ack leaves the row `sent` (or pending) and retry reuses `event_id`.
- Partial batch ack: accepted rows become `acked`; rejected rows become `failed`; remaining unacknowledged rows stay `sent` and retry. A retry never creates a second logical event.

## 7. Retry, backoff, and dead-letter handling

- Exponential backoff starts at 1 second, doubles per failure, caps at 5 minutes; retries resume on startup, reconnect, and next sync trigger.
- `failed` rows are not auto-retried infinitely. They are retained with `last_error` and can be retried explicitly (reset to `pending`, same `event_id`) or exported as dead-letter JSON for inspection/replay.
- Failed events never block local writes or block acking of other accepted events. Unacknowledged events are never silently deleted.
- Dead-letter export contains event envelope plus last_error/attempts and is redacted through the secret-scrubbing invariant (§11).

## 8. Pull cursor, apply atomicity, and schema rejection

### Authentication model (C4/C5)

- Pi generates a random bearer token (read from a file outside the repo) for `/events`; `/healthz` is unauthenticated and returns only status/schema_version.
- Owner enters the phone token manually in the app. The phone stores it **only** in the Dexie `device` table (`device.sync_token`), never in localStorage, bundle files, logs, or repo. The token is sent only as `Authorization: Bearer <token>` over the approved HTTPS/Tailscale topology.
- Missing or wrong token on `POST /events` returns HTTP 401 with no data and no token echo. The Pi logs method/path/status only, never Authorization headers or token values.
- Unauthenticated connectivity checks target `/healthz` only.

- Pi assigns each accepted event a monotonic `seq`. Pull request sends `pull_cursor`; Pi returns events with `seq > pull_cursor` in ascending `seq` order (bounded pages).
- Phone applies a page atomically: entity mutations, conflict archive writes (if any), idempotency dedupe, `applied_seq`, and `pull_cursor` update occur in one Dexie transaction.
- **Poison-page rule (explicit):** if a pulled event fails validation or apply, quarantine that event to `failed`/DLQ with the reason in the same transaction, make no entity mutation, advance `pull_cursor` and `applied_seq` past its `seq`, continue the page, and surface a persistent sync banner with the quarantined count/reason. Poison events never stall the cursor or break `applied_seq` contiguity; they remain retryable/exportable from the DLQ.
- Phone dedupes by `event_id` and `schema_hash`; repeated pulls of the same cursor apply nothing new.
- Unsupported `schema_version` or invalid `payload`/`schema_hash` is handled by the poison-page rule above (quarantine + cursor advance + banner).
- Out-of-order events for the same entity are processed by `seq`; stale lower-tuple events are skipped without overwriting and remain in the Pi log. Valid intermediate versions already superseded by a higher applied version are not archived as conflicts.

## 9. Retention, tombstones, and compaction

- Deletes emit `op: 'tombstone'`, `payload: null`, with incremented Lamport version; entity retains `deleted_at` as a tombstone row.
- A tombstone at the winning tuple is final against stale lower-version upserts; it is never resurrected by stale events.
- Tombstones are retained in the entity table indefinitely for Path C and are included in exports/backups. Event log rows may be compacted only after all known device cursors have passed them and a minimum retention floor (90 days) is met; the Pi records a `min_device_cursor`, and phone discovery rejects cursors older than the retained event floor rather than silently losing events.
- Conflict archive cap: bounded fixed-size ring of the newest 1000 conflict rows or 10 MiB per device, kept in Dexie. When the cap is reached, oldest rows are pruned in place inside the same Dexie transaction while `sync_meta['conflicts_overflow']` records in-memory prune count, first/last archived timestamps, and a rolling hash/count. No filesystem/file export or cryptographic file hashing happens inside a Dexie transaction. Optional user-triggered conflict export to a file happens outside the transaction.
- Dead-letter/outbox rows are bounded by export/retry workflow; unacknowledged events are never auto-deleted.

## 10. Conflict resolution

### Rules

1. **Phone wins over Pi.** Pi never authors events; a phone snapshot always supersedes the replica.
2. **Tie-break between phones is deterministic and symmetric:** higher `(entity_version, device_id)` wins. Both phones must compute the same winner regardless of arrival order.
3. **Higher tuple wins.** Lower tuple is stale; never overwrite/resurrect.
4. **Tombstones win against stale upserts.** A winning tombstone is never cleared by a lower-version upsert.
5. **Nothing discarded silently.** Losing competing snapshots are archived in `conflicts` (within cap) with secret scrubbing; stale historical events remain in Pi log per §8.
6. **Apply atomically.** Conflict archive write and winner entity update/cursor advance commit together; failure rolls back the whole apply transaction.

### Deterministic outcome table

| Case                                        | Local snapshot (tuple)                           | Incoming snapshot (tuple)                        | Outcome                                                               | Loser archived?                  |
| ------------------------------------------- | ------------------------------------------------ | ------------------------------------------------ | --------------------------------------------------------------------- | -------------------------------- |
| Concurrent edit, different devices          | upsert A `(v3, dev-a)`                           | upsert B `(v3, dev-b)`                           | Higher device_id wins; same result on both phones                     | Yes: loser payload in conflicts  |
| Concurrent edit, reverse order              | upsert B `(v3, dev-b)`                           | upsert A `(v3, dev-a)`                           | Same winner B; symmetry                                               | Yes: loser A                     |
| Same device same version, different payload | upsert A `(v3, dev-a)`                           | upsert B `(v3, dev-a)`                           | Protocol violation; quarantine incoming, do not overwrite             | Yes: quarantined payload         |
| Higher version edit                         | upsert `(v2, dev-a)`                             | upsert `(v3, dev-b)`                             | Apply v3 winner                                                       | No                               |
| Stale edit                                  | upsert `(v3, dev-b)`                             | upsert `(v2, dev-a)`                             | Ignore stale; winner stays v3                                         | No (stays in Pi log)             |
| Tie edit vs tombstone                       | tombstone `(v3, dev-a)`                          | upsert `(v3, dev-b)`                             | Higher device_id wins; if tombstone wins stays deleted                | Yes: loser archived              |
| Tie delete on higher device                 | upsert `(v3, dev-a)`                             | tombstone `(v3, dev-b)`                          | Tombstone wins if dev-b > dev-a                                       | Yes: loser upsert                |
| Stale resurrect attempt                     | tombstone `(v3, dev-b)`                          | upsert `(v2, dev-a)`                             | Ignore; stays deleted                                                 | No (stays in Pi log)             |
| Newer remote tombstone                      | upsert `(v2, dev-a)`                             | tombstone `(v3, dev-b)`                          | Apply tombstone v3; entity deleted                                    | No                               |
| Out-of-order pull                           | already applied v3                               | v2 arrives later in seq                          | Skip stale v2; do not archive valid intermediate                      | No                               |
| Duplicate after lost ack                    | any                                              | same event_id + same schema_hash                 | Idempotent success; no duplicate change                               | No                               |
| Duplicate event_id, different schema_hash   | any                                              | same event_id different hash                     | Reject idempotency conflict; no overwrite                             | Yes: rejected record quarantined |
| Partial batch ack                           | batch events E1 accepted, E2 rejected, E3 no ack | E1 acked, E2 failed, E3 sent→retry same event_id | Accepted durable; E3 retried; no duplicates                           | E2 retained as failed            |
| Crash before ack                            | sent row E1, no ack received                     | startup retry E1 same event_id                   | Pi dedupes; phone marks acked                                         | No                               |
| Conflicts cap overflow                      | 1001st conflict                                  | cap reached                                      | Export oldest batch + hash to overflow file, then prune; new row kept | Explicit export, not silent      |

### Loser archive format

```ts
{
  id: string,
  entity_type: 'expense' | 'place' | 'rate',
  entity_id: string,
  loser_payload: {
    op: 'upsert' | 'tombstone',
    version: number,
    device_id: string,
    payload: object | null,
    event_id: string,
    schema_hash: string,
    created_at: string
  },
  winner_version: number,
  winner_device_id: string,
  archived_at: string
}
```

## 11. Secret-scrubbing invariant

- Conflict/dead-letter payloads are built from an explicit entity-field whitelist only; arbitrary objects are rejected.
- Strip any key matching `token|secret|password|authorization|cookie|api[_-]?key` recursively before archiving/exporting; never store request headers or bearer tokens in conflicts, dead letters, or logs.
- Credentials remain outside the repo and PWA bundle; tests assert no secret-like fields survive archive/export.

## 12. Conformance tests before C2.3 approval

`tests/unit/sync/protocol.spec.ts` must cover: tie-break symmetry (both arrival orders produce same winner), partial batch ack transitions, crash-before-ack retry with same event_id, tombstone vs upsert winner/stale cases, conflicts cap overflow not silent, and schema-hash idempotency conflict rejection.
