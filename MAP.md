# MAP.md — vue-expense-recorder

**Status:** v5. Path A and Path B are closed on `main`. Pages is live (PRs #38–#41). Path C is the only scheduled work. The owner merges. Execution rules are in `PROTOCOL.md` v5.

## 1. Goal

A phone-first expense logger that works offline. The phone's IndexedDB is the source of truth. A Pi is a replica reached over Tailscale. Encrypted backups go to Google Drive. Geocoding goes through the Pi. The app is served from GitHub Pages.

## 2. Locked decisions

1. The phone (IndexedDB) is the source of truth. The Pi is a replica. The phone works without the Pi.
2. Transport: HTTPS through `tailscale serve` on the Pi's MagicDNS name (default, §10 P1).
3. Pi runtime: Node 24 (default, §10 P2).
4. Sync uses append-only events, a persistent outbox, idempotency keys, and retries.
5. Conflicts: phone wins. The losing snapshot goes to a conflicts archive. Nothing is discarded silently.
6. Deletes are tombstone events. A tombstone is never resurrected by a stale event.
7. **Exactly one Dexie upgrade in Path C: v4 → v5, in C3.** It includes the outbox, conflicts, device metadata, and the settings move from `localStorage` (C3.3). No other phase changes the Dexie version.
8. Backups: nightly SQLite snapshot, encrypted with `rclone crypt`, uploaded to Google Drive. The encryption password stays offline, outside the repo and the Pi (§10 P3).
9. No public Pi API. No plain HTTP. No direct phone-to-Drive backup.
10. No credentials in the PWA bundle or the repo.
11. No `.github/` changes without owner approval.
12. Sync and geocoding outages never block local entry.
13. Fallback topology: if GitHub Pages cannot reach the Pi from Pixel 9 Chrome, serve the PWA from the Pi over the tailnet. If both routes fail, the phase stops (§5.5).
14. Default for anything ambiguous is no change. Locked values are in §10.

## 3. Assumptions

- Path A and Path B are closed and merged.
- Phase 4b (install and reopen) and 4c (offline) are recorded as passed before C0 starts.
- Pixel 9 with current Chrome is the primary test device.
- The second device for C9.2 is supplied by the owner.
- The Pi runs the current dev service, which stays untouched. Path C adds a separate sync service.
- Settings and expense history stay local. Only events and backups leave the phone.

## 4. Current state

- Pages live at `https://19r3ka.github.io/vue-expense-recorder/`, via `pages.yml` on `main` (PR #40, first run green).
- The tag-triggered `deploy` workflow was removed (PR #41). Only `pages.yml` deploys.
- 66 test files, 217 tests passing on `main` (after PR #38).
- Dexie v4 in production code. No outbox, no device ID, no sync.
- Path B human checks H1, H2, H3: **to confirm** before C0 starts (see §9).
- Phase 4b result: **pending** before C0 starts.

## 5. Data model

Drafts. The authoritative versions are in `docs/sync-protocol.md` after C2.3 is approved.

```ts
// Event envelope (draft; finalized in C2)
type SyncEvent = {
  event_id: string // UUID v4; idempotency key
  device_id: string // stable per install
  entity_type: 'expense' | 'place' | 'rate'
  entity_id: string
  entity_version: number // the entity's version at this event
  op: 'upsert' | 'tombstone'
  payload: object | null // full entity snapshot; null for tombstone
  schema_version: 5
  created_at: string // ISO 8601
}

// Phone (Dexie v5 additions)
// outbox:    event_id (pk), status: 'pending' | 'sent' | 'acked', attempts, last_error
// conflicts: id (pk), entity_type, entity_id, loser_payload, winner_version, archived_at
// device:    id (pk), created_at, sync_token?  // owner-entered phone token, stored only in Dexie device table
// sync_meta: key (pk), value   // pull cursor, last_success_at
```

## 6. Tasks

Gate types:

- **AUTO:** the agent runs the phase to completion.
- **HM (human at merge):** the agent writes `docs/device-checks/<ID>.md`. The owner runs it and records the result in the PR. The agent does not wait.
- **BLOCK:** the agent stops until the named approval or result exists.

Each phase is one branch and one PR, stacked on the previous one. Each task is one commit with its ID at the start of the message.

### PR-00 — Plan v5 (owner merges first)

Branch `docs/c00-plan-v5`. Replaces `MAP.md` and `PROTOCOL.md`.

- [ ] **PR-00** Both files merged. _Done when:_ `grep -n "Status:\*\* v5" MAP.md` matches.

### C0 — Connectivity spike (`docs/c0-spike`, BLOCK at C0.3)

- [ ] **C0.1** Write `docs/architecture-c0.md`: PWA origin, Pi MagicDNS name, intended API origin. No secrets. _Done when:_ the file exists and contains no token, key, or IP that is marked as secret.
- [ ] **C0.2** Write `docs/device-checks/C0.md` with exact `tailscale serve` commands that expose only a health endpoint (`/healthz` returning `{ "ok": true }`). The owner runs them. _Done when:_ the file exists. The agent makes no change to the dev service.
- [ ] **C0.3 BLOCK:** Owner runs C0.md. Pixel 9 Chrome tests the GitHub Pages origin calling the health endpoint over HTTPS. Pass or fail, with the console output recorded. If it fails, the agent tests fallback F13 (PWA served from the Pi over the tailnet) using the same method. _Done when:_ one topology passes on Pixel 9 Chrome. If both fail, **STOP**.

### C1 — Toolchain (`chore/c1-toolchain`, AUTO)

Isolated. No sync code. A version is used only if it is published and stable, and the agent verifies that from the registry before changing anything.

- [ ] **C1.1** Write `docs/versions.md` with the current and target version of Node, npm, Vite, Vitest, vue-tsc, and the Vue plugins, and the baseline results. _Done when:_ every row has a version verified from the registry.
- [ ] **C1.2** Upgrade Vite, Vitest, vue-tsc, and required plugins to target versions that are stable. If a target major is not stable, keep the current version and record it in `docs/versions.md`. _Done when:_ type-check, `npx vitest run`, and build exit 0.
- [ ] **C1.3** Check `radix-vue`, `reka-ui`, `defu`, `nanoid`, and TypeScript compiler options for deprecations. Apply only required changes. _Done when:_ type-check, tests, and build exit 0.

_Phase VERIFY:_ type-check, `npx vitest run`, build.

### C2 — Sync protocol (`docs/c2-protocol`, BLOCK at C2.3)

- [ ] **C2.1** Write `docs/sync-protocol.md`: event envelope, entity and device identity, idempotency, per-entity versioning, ordering, ack semantics, retry and duplicate handling, pull cursor, schema rejection, tombstone retention. _Done when:_ each field in §5 is defined, with an example for each case.
- [ ] **C2.2** In the same file: phone-wins rule, version comparison, delete-versus-edit outcome, loser archive format, stale and out-of-order handling. _Done when:_ each conflict case has a deterministic outcome written as a table row.
- [ ] **C2.3 BLOCK:** Owner reads `docs/sync-protocol.md` (about 15 minutes) and replies "approved" or lists required changes. _Done when:_ approval is recorded in the PR. No sync code is written before this.

### C3 — Phone events and Dexie v5 (`feat/c3-phone-events`, AUTO after C2.3)

The only Dexie upgrade in Path C.

- [ ] **C3.1** Add Dexie v5 with `outbox`, `conflicts`, `device`, and `sync_meta`. The upgrade preserves all v4 data. _Done when:_ a v4 fixture migrates with expenses, places, rates, and tombstones unchanged.
- [ ] **C3.2** Add `getDeviceId()`, which creates and stores a UUID once. _Done when:_ the ID is the same after a reload in a test.
- [ ] **C3.3** Move the remaining `localStorage` settings into Dexie within the same v5 upgrade. _Done when:_ settings round-trip through the migration, and `grep -rn "localStorage" src` returns only the migration reader.
- [ ] **C3.4** Add the event builder and outbox append. Events match §5. _Done when:_ unit tests check the envelope and that writes are atomic with the entity change.
- [ ] **C3.5** Wire every expense, place, and rate writer to emit one event. Deletes emit a tombstone. Audit and list every write path: seed, import, OCR confirm, batch save, edit, delete. _Done when:_ each writer has a test asserting exactly one event, and `grep -rn "db.expenses.\(add\|put\|update\|delete\)" src` shows no writer outside the event-emitting layer.
- [ ] **C3.6** Outbox state: pending until acked. A retry never creates a second logical event. _Done when:_ tests cover pending → sent → acked and a retry after a lost ack.

_Phase VERIFY:_ type-check, `npx vitest run`, build, Gate G1 (schema guard) and G2 (event guard) from PROTOCOL §2.

### C4 — Pi ingestion (`feat/c4-pi-ingest`, AUTO, HM)

- [ ] **C4.1** Scaffold `sync-service/` with an SQLite schema for devices, events, entity versions, and conflicts. Use built-in `node:sqlite` on Node 24 (§10 P4). _Done when:_ the schema test creates the database from scratch.
- [ ] **C4.2** Bearer-token auth and validation. Reject bad credentials, malformed payloads, and unsupported `schema_version`. The token is read from a file outside the repo. _Done when:_ tests cover each rejection, and `gitleaks detect --no-git` finds no token in the repo.
- [ ] **C4.3** Idempotent ingestion. A duplicate `event_id` after the first durable write is a no-op. _Done when:_ a replay test shows one stored row.
- [ ] **C4.4** Bind to the Tailscale interface only. _Done when:_ `ss -ltn` (run by the owner, see the checklist) shows no `0.0.0.0` listener for the sync port.
- [ ] **C4.5** `/healthz` returns status and schema version only. No data, no secrets. Logs contain no tokens. _Done when:_ tests check the response body.
- [ ] **C4.6** HM: write `docs/device-checks/C4.md` with the systemd unit and the owner's install commands. The unit is separate from the dev service. _Done when:_ the file is committed.

### C5 — Sync client and conflicts (`feat/c5-sync-client`, AUTO)

- [ ] **C5.1** Pure conflict resolver: phone wins, loser snapshot goes to `conflicts`. Tests cover concurrent edits, stale events, duplicates, and delete-versus-edit. _Done when:_ every case in `docs/sync-protocol.md` has a passing test.
- [ ] **C5.2** Push client: sends pending events, updates the outbox on ack, and leaves failures pending. _Done when:_ mocked tests show no ack → event stays pending.
- [ ] **C5.3** Pull client: validates, deduplicates, orders, and applies each event once. _Done when:_ repeated pulls of the same cursor apply nothing new.
- [ ] **C5.4** Exponential backoff with a cap. Resumes on startup and on reconnect. _Done when:_ tests cover failure, backoff growth, the cap, and resume.
- [ ] **C5.5** Sync status: pending, failed, last success. The Path B pending counter keeps its meaning. _Done when:_ component tests show the three states.

_Phase VERIFY:_ type-check, `npx vitest run`, build.

### C6 — Geocoding proxy (`feat/c6-geocoding-proxy`, AUTO, HM)

- [ ] **C6.1** Pi endpoint validates coordinates and calls the provider. Provider credentials stay on the Pi. _Done when:_ a test shows the key is absent from responses and from the client bundle.
- [ ] **C6.2** `useGeocoding.ts` uses the proxy, with a cache and a fallback. _Done when:_ tests cover success, cache hit, timeout, offline, and provider error.
- [ ] **C6.3** HM: device check on Pixel 9 (`docs/device-checks/C6.md`). Expect the approved endpoint, and local entry still works with the proxy stopped. _Done when:_ the owner records the result.

### C7 — Backups and restore (`feat/c7-backups`, HM with BLOCK at C7.4)

- [ ] **C7.1** Snapshot script using SQLite's online backup, so the live database is never copied mid-write. _Done when:_ the snapshot opens and passes `PRAGMA integrity_check`, and the live file is unchanged.
- [ ] **C7.2** HM: owner runs the `rclone config` steps in `docs/device-checks/C7.md` and enters the crypt password. The agent writes the config template with placeholders only. _Done when:_ `rclone ls` of the encrypted remote lists the upload, and the file contents are unreadable without the password.
- [ ] **C7.3** Restore script that writes to a temporary directory. The live replica is never touched. A short runbook in `docs/restore.md`. _Done when:_ the script runs against a test snapshot.
- [ ] **C7.4 BLOCK:** Owner runs the restore drill from the runbook. The agent compares row, event, and tombstone counts with the snapshot. _Done when:_ the owner records integrity_check = ok and matching counts. Upload success alone does not count.

### C8 — Production PWA (`chore/c8-prod-pwa`, AUTO, HM)

- [ ] **C8.1** The phone loads the production build over the approved topology from C0. _Done when:_ the app's API origin matches the C0 result.
- [ ] **C8.2** The sync service runs as its own systemd unit. Restart and logs verified by the owner. _Done when:_ the owner's checklist output shows it running after restart.
- [ ] **C8.3** HM: installed PWA opens offline, survives a restart, and resumes sync after reconnect (`docs/device-checks/C8.md`). _Done when:_ the owner records the result.
- [ ] **C8.4** Local gitleaks and knip checks. _Done when:_ both pass, or each finding is listed with a decision.
- [ ] **C8.5** Bundle-size and coverage budgets written to `docs/budgets.md`. _Done when:_ the numbers are reproducible with a command.
- [ ] **C8.6** CI gates are proposed in `docs/ci-proposal.md` only. Nothing in `.github/` changes. _Done when:_ the proposal exists.

### C9 — Closure (`docs/c9-closure`, AUTO plus HM)

- [ ] **C9.1** Focused tests for protocol, outbox, conflicts, and the Pi service. _Done when:_ duplicate, retry, stale, and tombstone cases pass.
- [ ] **C9.2** HM: two-device sync. Create, edit, delete, offline recovery, and retry, with no duplicates and no resurrected deletes (`docs/device-checks/C9.md`). _Done when:_ the owner records the result.
- [ ] **C9.3** Forced conflict: the loser is archived and the phone-wins result is applied. _Done when:_ the test or check output shows both.
- [ ] **C9.4** Restore evidence from C7.4 recorded. _Done when:_ the counts are in `docs/evidence/`.
- [ ] **C9.5** Five-command gate plus the Path C guards: `npm run type-check && npx vitest run && npm run build && npm run lint && npm run format:check`. _Done when:_ all five exit 0 and G1–G4 pass.
- [ ] **C9.6** Update §6 with PR numbers and §9 to "None". _Done when:_ every C task has a status.

**Path C is complete when `main` passes C9.5 and the owner records C0.3, C2.3, C6.3, C7.4, C8.3, and C9.2.**

## 7. Tool decisions

- Path C adds the sync service and its SQLite library. Use built-in `node:sqlite` on Node 24. Use `better-sqlite3` only if `node:sqlite` fails on the Pi, and record the reason in `docs/decisions-c.md`.
- `rclone` is installed on the Pi with the system package manager. It is not a project dependency.
- Vite, Vitest, and vue-tsc move only in C1, and only to stable targets.
- No new dependency in the PWA beyond what C1 to C6 require. Each addition is listed in `docs/decisions-c.md`.

## 8. Execution

See `PROTOCOL.md` v5.

## 9. Owner touchpoints (complete list)

1. Merge PR-00.
2. Confirm 4b and 4c are recorded. Confirm Path B H1, H2, H3 are recorded. Reply "confirmed" or name the missing one.
3. C0.3: run the connectivity checklist on Pixel 9 and report pass or fail (blocking).
4. C2.3: read `docs/sync-protocol.md` and reply "approved" or list changes (blocking, about 15 minutes).
5. C4.6, C8.2: run the systemd install commands the agent writes, and paste the output (about 10 minutes).
6. C7.2: run the `rclone` setup and enter the crypt password once (about 20 minutes).
7. C6.3, C8.3, C9.2: device checks (C9.2 needs your second device).
8. C7.4: run the restore drill (blocking for closure).
9. Merge the Path C stack in order.

- Current blocker (C7.4): owner must run C7.2 rclone setup and C7.4 restore drill from `docs/device-checks/C7.md` / `docs/restore.md` and record integrity + matching counts in the C7 PR.

Nothing else needs owner time.

## 10. Decisions

| ID  | Decision            | Value                                                                  | Status                                   |
| --- | ------------------- | ---------------------------------------------------------------------- | ---------------------------------------- |
| P1  | Pi HTTPS name       | `tailscale serve` on the MagicDNS name                                 | Default, confirm or change               |
| P2  | Pi runtime          | Node 24                                                                | Default, confirm or change               |
| P3  | Encryption password | Held by the owner, offline; the Pi gets only the derived rclone config | Default, confirm or change               |
| P4  | Pi SQLite library   | `node:sqlite`; `better-sqlite3` only as fallback                       | Default                                  |
| P5  | Design review       | Mandatory (C2.3)                                                       | Locked                                   |
| P6  | Conflict rule       | Phone wins; loser archived                                             | Locked                                   |
| P7  | Dexie upgrade count | Exactly one, v4→v5 in C3                                               | Locked                                   |
| P8  | Fallback topology   | PWA served from the Pi over the tailnet, if Pages cannot reach the Pi  | Locked, used only if C0.3 fails on Pages |

"Default" means the agent proceeds with the stated value. The owner only needs to reply if a value is wrong.
