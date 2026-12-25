# PROTOCOL.md — execution rules and gates (v5)

**Scope:** `vue-expense-recorder`. The plan is in `MAP.md`. This file defines how the agent works, and when it must stop.

**What changed from v4:** Path C adds three kinds of gate. HM gates let the agent continue while the owner checks something later. BLOCK gates stop the agent until a named approval or device result exists. Guards are automated checks that prevent the highest-risk mistakes in sync: duplicate writes, extra Dexie upgrades, plaintext secrets, and resurrected deletes.

## 0. Principles

1. Automate everything deterministic. Formatting, lint, types, tests, build, and guards are tools, not judgment.
2. Locked values first. Use MAP §10. Record any assumption in `docs/decisions-c.md`.
3. One phase, one branch, one PR, stacked. One task, one commit, with its ID at the start of the message.
4. Touch only `ALLOWED_FILES` for the phase.
5. Start only the phases in MAP §6, in order.
6. The owner acts only as MAP §9 lists.
7. The phone works without the Pi. No change may break local entry.

## 1. Pinned tooling

- Versions are authoritative in `package.json` and `package-lock.json`.
- Tool upgrades happen only in C1, and only to stable versions verified from the registry.
- Test command: `npx vitest run`. Never `npm run test:unit`, which is watch mode.
- Pi: Node 24, `node:sqlite` (MAP §7). `rclone` from the system package manager.
- No new project dependency without a line in `docs/decisions-c.md` that names the reason.

## 2. Gates

**Gate A: pre-commit.** ESLint and Prettier on staged files.

**Gate B: baseline.** Once per phase, on the starting branch:

```
npm run type-check
npx vitest run
npm run build
```

Each must exit 0. If one fails, stop (§5.5).

**Gate E: phase VERIFY.** The VERIFY line for the phase in MAP §6, run once at the end of the phase.

**Guards.** Automated, run in the phases that name them:

- **G1 Schema guard.** Dexie version changes only in C3. Check: `git diff <base> -- src/db/dexie.ts | grep "version("` shows the v5 addition only in C3.
- **G2 Event guard.** Every expense, place, and rate writer emits exactly one event. Tests in C3.5 must pass.
- **G3 Secret guard.** `gitleaks detect --no-git --source .` (local, C8.4) finds nothing. `grep -rn "BEGIN .*PRIVATE\|api[_-]key\|password" src sync-service` returns nothing in committed code.
- **G4 Network guard.** The built bundle contains no `http://` URL to the Pi or a provider. Check: `grep -rn "http://" dist` returns nothing.

**Gate BLOCK.** The agent writes what it needs, then stops. It resumes only when the named approval or result is in the repo or the PR. The approval appears as a file, a PR comment, or a line in `docs/decisions-c.md`.

**Gate HM.** The agent writes `docs/device-checks/<ID>.md` with numbered steps and an expected result for each. The PR is marked `HM: <ID>`. The agent continues. The owner records the result before merging.

## 3. Phase contract

Each PR body states:

- `PHASE` and its MAP ID.
- `TASKS` with checkboxes and evidence (command and exit code, or file path).
- `ALLOWED_FILES`.
- `INVARIANTS`: Dexie v5 only in C3; no `.github/` change; no credentials in repo or bundle; no public listener; no unacknowledged event deleted.
- `VERIFY`: Gate E and guard results with exit codes.
- `GATE`: AUTO, HM with the checklist path, or BLOCK with the approval needed.

## 4. Characterization rule

Before changing behavior, add tests that pin current behavior. Never edit an existing assertion. Never weaken a failing test.

## 5. Execution loop (agent)

### 5.1 Start of phase

1. Read MAP §2, §6 (the phase), §9, §10, and this file.
2. Check the prerequisite. A BLOCK gate that lacks its approval means the phase does not start.
3. Create the branch from the previous phase branch, or from `main` for PR-00 and C0. Use only `feat/`, `fix/`, `docs/`, `chore/`, `refactor/`, `test/`.
4. Run Gate B once.
5. Open `docs/evidence/<phase>.md`. Append to it as each task completes.

### 5.2 Per task

1. Implement inside `ALLOWED_FILES`.
2. Run the task's targeted check (§8).
3. Append the result to the evidence file.
4. Commit with the task ID.

### 5.3 End of phase

1. Run Gate E and any guards named for the phase.
2. Write any HM checklist.
3. Push. Open the PR with the §3 body.
4. Continue with the next phase unless it is blocked (§5.4).

### 5.4 Blocked phase

If a BLOCK gate has no approval yet, the agent does everything that doesn't depend on it, opens the PR, writes the blocker to MAP §9, and stops. Work that is independent of the block can continue on other branches. For Path C, the sync code (C3 onward) waits for C2.3. C1 and the C2 drafts do not.

### 5.5 Stop conditions

The agent stops and reports only for these:

1. A prerequisite is missing (for example, 4b or 4c not recorded, or Path B H1–H3 unconfirmed).
2. C0.3 fails on both topologies (F13 and the Pages route).
3. A file outside `ALLOWED_FILES` must change. Write one line to MAP §9 and stop.
4. A destructive git step is needed. Show `git status` and wait for "go".
5. Gate E or a guard fails twice on the same change. Revert that file, split the task, retry once, then stop.
6. A required file is missing from the repo.
7. A guard fails that suggests data loss or a leaked credential. Stop immediately, even on the first failure.

Any other ambiguity uses the MAP §10 default and is recorded in `docs/decisions-c.md`.

### 5.6 Stacking and merges

- Order: PR-00 → `docs/c0-spike` → `chore/c1-toolchain` → `docs/c2-protocol` → `feat/c3-phone-events` → `feat/c4-pi-ingest` → `feat/c5-sync-client` → `feat/c6-geocoding-proxy` → `feat/c7-backups` → `chore/c8-prod-pwa` → `docs/c9-closure`.
- The owner merges in this order, with merge commits. Merges may be batched.
- A HM PR merges only after its result is recorded. A BLOCK PR merges only after its approval is recorded.

## 6. Failure handling

- A check fails twice on the same change: revert that file, split the task, retry once.
- A test the task didn't touch fails: stop. Don't change unrelated tests.
- An unacknowledged event would be deleted by any change: stop immediately (G2 or §5.5 item 7).
- A device check fails: fix on the same branch as a new commit. Don't rewrite history.
- A destructive git step: show `git status` and the remote state, then wait.
- An idea outside MAP §6: add it to MAP §6 "Deferred". Don't start it.

## 7. Targeted checks

| Change            | Check                                                          |
| ----------------- | -------------------------------------------------------------- |
| Dexie migration   | `npx vitest run tests/unit/db/v5.spec.ts` against a v4 fixture |
| Event writer      | `npx vitest run <writer spec>` asserts exactly one event       |
| Outbox            | `npx vitest run tests/unit/sync/outbox.spec.ts`                |
| Conflict resolver | `npx vitest run tests/unit/sync/conflicts.spec.ts`             |
| Pi ingestion      | `npx vitest run sync-service`                                  |
| Geocoding proxy   | `npx vitest run tests/unit/composables/useGeocoding.spec.ts`   |
| Snapshot          | `sqlite3 <snapshot> "PRAGMA integrity_check"` prints `ok`      |
| Restore           | counts compared with the snapshot (C7.4 record)                |
| Bundle            | G4 grep                                                        |
| Secrets           | G3 gitleaks and grep                                           |
| Device checklist  | file exists with numbered steps                                |

## 8. Owner touchpoints

See MAP §9. The owner runs commands the agent writes, reads the PR bodies and `docs/evidence/`, and records results in the PR. The owner doesn't answer questions during a run.

## 9. Agent report

Final message, 25 lines or fewer:

```
STATUS: DONE | STOPPED | BLOCKED — <phase>
WHAT CHANGED: up to 3 bullets, each under 15 words
CHECKS: command | exit | result
GUARDS: G1 | G2 | G3 | G4 | result
BLOCKS: gate name and what it waits for, or "None"
DEVICE CHECKS: ID | status (written | awaiting owner | passed | failed)
NEEDS YOU: exact action and reason, or "None"
DEVIATIONS: where the plan contradicted the repo, or "None"
NEXT: next task ID and whether it is starting
```

Raw logs go to `docs/logs/<phase>.txt`. Link them. Don't paste them.
