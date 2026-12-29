# Sync protocol (Path C — draft for C2.3 approval)

Status: draft for owner review at C2.3. No sync implementation may start before approval.

## 1. Scope and guarantees

- The phone's IndexedDB is the source of truth. The Pi is a replica reached over HTTPS through Tailscale.
- The phone works offline without the Pi. Sync failures never block local entry.
- Sync uses append-only events, a persistent outbox, idempotency keys, and retry.
- Only events and backups leave the phone. No credentials are stored in the PWA bundle or repo.
- Schema version for Path C events and the Dexie v5 database is `5`.

## 2. Event envelope

Every write emits exactly one event with this envelope (MAP §5):

```ts
type SyncEvent = {
  event_id: string // UUID v4; idempotency key
  device_id: string // stable UUID per install
  entity_type: 'expense' | 'place' | 'rate'
  entity_id: string // UUID for expense/place; currency+date key for rate
  entity_version: number // entity version at the moment of the event
  op: 'upsert' | 'tombstone'
  payload: object | null // full entity snapshot; null for tombstone
  schema_version: 5
  created_at: string // ISO-8601 event creation time
}
```

### Field definitions

| Field            | Definition                                                                                                                              | Example                            |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `event_id`       | New UUID v4 generated once when the outbox row is created. Used as the idempotency key. Never regenerated on retry.                     | `9b2e...`                          |
| `device_id`      | Stable UUID created once in the phone's `device` table. Included in every event from that install.                                      | `4c1a...`                          |
| `entity_type`    | One of `expense`, `place`, `rate`.                                                                                                      | `expense`                          |
| `entity_id`      | Stable entity key: expense/place UUID, or rate key `${currency}:${date}` represented by the rate row's currency+date identity.          | `11111111-...` or `EUR:2026-01-15` |
| `entity_version` | Positive integer version of the entity snapshot carried by this event. Starts at 1 for a new entity; increases by one on each mutation. | `3`                                |
| `op`             | `upsert` for create/update, `tombstone` for delete.                                                                                     | `upsert`                           |
| `payload`        | Full entity snapshot matching `schema_version` for `upsert`; `null` for `tombstone`.                                                    | `{...expenseV5}`                   |
| `schema_version` | Event/entity schema version. Path C emits only `5`.                                                                                     | `5`                                |
| `created_at`     | Event timestamp in ISO-8601 format, generated on the phone.                                                                             | `2026-12-29T17:00:00.000Z`         |

### Entity identity

- **Expense**: `id` is a device-generated UUID v4; `entity_type = 'expense'`, `entity_id = expense.id`.
- **Place**: `id` is a device-generated UUID v4; `entity_type = 'place'`, `entity_id = place.id`.
- **Rate**: natural key is `(currency, date)`; `entity_type = 'rate'`, `entity_id = "${currency}:${date}"`. The payload carries `currency`, `date`, and integer `rate_micro`.
- **Device**: `device_id` is generated once by `getDeviceId()`, stored in Dexie `device` table (`id`, `created_at`), and survives reloads.

### Examples

Create expense (`upsert`):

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
  "created_at": "2026-12-29T17:00:00.000Z"
}
```

Delete expense (`tombstone`):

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
  "created_at": "2026-12-29T17:01:00.000Z"
}
```

Rate upsert example: `entity_id="EUR:2026-01-15"`, `entity_type="rate"`, payload `{currency:"EUR",date:"2026-01-15",rate_micro:655957000,updated_at:"..."}`.

## 3. Phone storage (Dexie v5 additions)

```ts
// outbox:    event_id (pk), status: 'pending' | 'sent' | 'acked', attempts, last_error
// conflicts: id (pk), entity_type, entity_id, loser_payload, winner_version, archived_at
// device:    id (pk), created_at
// sync_meta: key (pk), value   // pull cursor, last_success_at
```

- Entity mutation and outbox append happen in one Dexie transaction. A local write without its event is invalid.
- `outbox.status` transitions `pending → sent → acked`.
- Retries keep the same `event_id`; attempts increases and `last_error` records the latest failure.
- Acked rows may be retained until a compaction policy is approved; unacknowledged events are never deleted.

## 4. Idempotency and duplicate handling

- `event_id` is globally unique and is the idempotency key on both phone and Pi.
- Pi ingestion checks `events.event_id` in the same transaction as the durable write. If it already exists, the request returns success without inserting a second row or changing entity state.
- Phone retries after a lost ack reuse the original `event_id`; a duplicate ack is harmlessly idempotent.
- If the Pi sees two different payloads for the same `event_id`, it rejects the second as malformed idempotency conflict (no overwrite).

## 5. Per-entity versioning and ordering

- Each entity has a monotonic `version` starting at 1; every local mutation increments it by exactly 1 and sets `updated_at`.
- An event carries `entity_version` equal to the snapshot version at emission.
- Events for one entity are ordered by `entity_version`; `created_at` is advisory and may tie due clock skew.
- A lower-version event arriving after a higher version is **stale** and must not overwrite the higher version.
- Equal-version events with identical payload are duplicates and ignored; equal-version events with different payload are conflict candidates and resolved by §9.
- Outbox push preserves creation order per entity/device; server applies events idempotently and stores every accepted event in an append-only events log.

## 6. Ack semantics

- `POST /events` (Pi) returns an ack only after the event is durably committed in SQLite.
- Ack payload identifies accepted `event_id` values and any rejected IDs with reason. A single request may include multiple events; each event is independently accepted/rejected, and accepted events stay accepted even if another event in the batch is rejected.
- Phone marks `sent` when the request is dispatched and `acked` only when a matching ack is received.
- A timeout or network error before ack leaves the row `sent`/pending for retry with the same `event_id`.
- A duplicate request after a lost ack returns the same success outcome and does not create another event.

## 7. Retry and backoff

- Exponential backoff starts at 1 second, doubles per failed attempt, and caps at 5 minutes; jitter is optional.
- Retries resume on app startup, on reconnect, and on the next sync trigger.
- Failed events remain pending; sync outages never block local writes.
- A rejected event (validation/schema error) is moved to `failed`/dead-letter state with `last_error` and is not retried infinitely.

## 8. Pull cursor and schema rejection

- `sync_meta['pull_cursor']` stores the last successfully applied Pi event sequence/cursor.
- Pull requests send the cursor; the Pi returns events with sequence greater than the cursor in ascending sequence order.
- The phone applies each pulled event at most once (dedupe by `event_id`), applies in sequence order, then advances the cursor atomically after successful apply.
- Repeating a pull with the same cursor returns nothing new or is a no-op after dedupe.
- Unsupported `schema_version` (including future versions) is rejected with a clear error and does not mutate data. Events with malformed payloads are rejected without partial writes.

## 9. Tombstone retention

- Deletes emit `op: 'tombstone'`, `payload: null`, with `entity_version` incremented.
- A tombstone is never resurrected by a stale upsert with a lower version.
- Tombstones are retained indefinitely in the event log and as an entity field `deleted_at` (soft delete); they may be compacted only by a future explicit retention policy, never in Path C automatically.
- Pull clients receiving a tombstone mark the entity deleted (`deleted_at`) and exclude it from selectors, while keeping the raw row.
