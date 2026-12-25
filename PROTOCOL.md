# PROTOCOL.md — brownfield execution protocol (v4)

**Scope:** `vue-expense-recorder`. The plan is in `MAP.md`. This file defines how work is done.

**What changed from v3.1:** Path B is the scheduled work. Human checks are three device checklists, written by the agent, that never block the agent. Every decision has a locked value, so no run waits for an answer. Evidence goes into the repo, so the owner reads files rather than running commands.

## 0. Principles

1. **Automate everything deterministic.** Formatting, lint, types, tests, build, and guards run as tools, never as AI judgment.
2. **Locked decisions only.** Use the values in MAP §10. Record any assumption in `docs/decisions-b.md`. Do not ask the owner a question during a run.
3. **One phase, one branch, one PR.** Each task is one commit with its ID at the start of the message. Agents never merge and never edit `.github/`.
4. **Bounded slices.** Touch only `ALLOWED_FILES` for the phase.
5. **Only scheduled work.** Start only phases in MAP §6, in order.
6. **Minimal owner contact.** The owner acts only as MAP §9 lists.

## 1. Pinned tooling

Versions are authoritative in `package.json` and `package-lock.json`. Path B adds no dependencies.

| Tool                                             | Version (per `package.json`) | Role                                                  |
| ------------------------------------------------ | ---------------------------- | ----------------------------------------------------- |
| Node                                             | 24.x (local)                 | runtime                                               |
| Vue 3, Vite, TypeScript                          | per `package.json`           | framework, bundler, language                          |
| `vue-tsc`                                        | per `package.json`           | type-check                                            |
| ESLint 9 (flat), `eslint-plugin-vue`, Prettier 3 | per `package.json`           | lint and format                                       |
| Dexie                                            | `^4.2.1`                     | IndexedDB; Path B changes the schema, not the library |
| vite-plugin-pwa                                  | `^2.0.0`                     | PWA                                                   |
| Vitest                                           | per `package.json`           | tests; always `npx vitest run`                        |

**Test command rule.** `npm run test:unit` runs `vitest` in watch mode in a terminal. Agents always use `npx vitest run`.

**Node note.** Node 24 is local. CI uses Node 20. Not changed in Path B.

## 2. Gates

**Gate A: pre-commit (husky, lint-staged).** ESLint and Prettier on staged files.

**Gate B: baseline, once per phase, before its first task.**

```
npm run type-check
npx vitest run
npm run build
```

All three must exit 0 on the phase's starting branch. If one fails, stop (§5.5).

**Gate E: phase VERIFY.** The VERIFY line in MAP §6, run once at the end of each phase.

**Gate G: guards.** These run in the phases that name them:

- **Schema guard.** Only B2 changes the Dexie version. Check: `git diff <base> -- src/db/dexie.ts | grep "version("` shows changes only in B2.
- **Money guard.** B2.11 (`money-invariant.spec.ts`) must pass.
- **Tombstone guard.** B8.3 (`tombstones.spec.ts`) must pass.
- **Scope guard.** B8.4 `find src -path "*sync*" -o -path "*outbox*"` prints nothing.

**Gate H: human at merge.** The agent writes `docs/device-checks/<ID>.md` with numbered steps and an expected result for each step. The PR is marked `HM: <ID>`. The agent continues to the next phase without waiting. The owner runs the checklist and records the result in the PR before merging.

## 3. Phase contract

Every phase PR body states:

- `PHASE`: the MAP ID, for example `B4`.
- `TASKS`: each task ID with its checkbox ticked and the evidence (command and exit code, or file path).
- `ALLOWED_FILES`: explicit paths. Nothing else changes.
- `INVARIANTS`: Dexie version changes only in B2; `schema_version` stays 4; no `src/sync/`, outbox, or Pi code; no new dependencies; existing test assertions unchanged.
- `VERIFY`: the Gate E results with exit codes.
- `GATE`: AUTO, or `HM: <ID>` with the path to its checklist.

Commit messages: `B4.2: add toBase with half-away-from-zero rounding`. The body states the Done-when check and its result.

## 4. Characterization rule

Before changing behavior, add tests that pin current behavior. Never edit an existing assertion. Never weaken a failing test.

## 5. Execution loop (agent)

### 5.1 Start of phase

1. Read MAP §2, §6 (the phase), §9, §10.
2. Check the phase's prerequisites. B0.1 checks that Path A is closed. Every other phase checks that the previous phase branch exists and passes Gate B.
3. Create the branch from the previous phase branch (or from `main` for PR-00 and B0): `git switch <previous> && git switch -c <prefix>/<name>`. Allowed prefixes: `feat/`, `fix/`, `docs/`, `chore/`, `refactor/`, `test/`. Never `cleanup/`. Never work on `main`.
4. Run Gate B once.
5. Write `docs/evidence/<phase>.md` as the phase log. Append to it as each task completes.

### 5.2 Per task

1. Implement within `ALLOWED_FILES`.
2. Run the task's targeted check (§8). Not the full suite.
3. Append the result to `docs/evidence/<phase>.md`.
4. Commit with the task ID.

### 5.3 End of phase

1. Run Gate E.
2. If the phase is HM, write its checklist (§2, Gate H).
3. Push. Open the PR with the §3 body. Mark `HM: <ID>` if applicable.
4. Start the next phase immediately, from this branch. Do not wait for a merge or a device result.

### 5.4 Human checks that fail

The owner records a failure in the PR. The agent fixes it on that branch as a new commit, reruns Gate E, and pushes. It does not rewrite history. Later phases are rebased only if the owner asks for it.

### 5.5 Stop conditions

The agent stops and writes its report only for these:

1. Prerequisite not met (B0.1: Path A not closed; Gate B fails).
2. A file outside `ALLOWED_FILES` must change. Write one line to MAP §9 and stop.
3. A destructive git step is needed (`reset --hard`, force push, branch delete, rewriting a pushed branch). Show `git status` and wait for "go".
4. Gate E fails twice on the same change. Revert that file, split the task, retry once. If it fails again, stop.
5. A required file is missing from the repo (for example, a Tesseract file in F1.2).

Any other ambiguity uses the default in MAP §10 and is recorded in `docs/decisions-b.md`.

### 5.6 Stacking and merges

- Branch order: PR-00 → `docs/b0-verify` → `fix/ocr-local-assets` → `feat/b1-pure-data` → `feat/b2-runtime-schema-backup` → `feat/b3-places` → `feat/b4-fx-analytics` → `feat/b5-batch-logging` → `feat/b6-budgets` → `feat/b7-suggestions` → `docs/b8-closure`.
- The owner merges in this order with merge commits. Merges may be batched.
- An HM PR is merged only after its checklist result is recorded. A later PR never merges before an earlier one.

## 6. Tool change rule

Path B makes no tool changes. Any proposed tool change goes to MAP §10 as a deferred item and is not started.

## 7. Failure handling

- A targeted check fails twice on the same change: revert the file (`git checkout -- <file>`), split the task, and retry once.
- A test fails that the task did not touch: stop (§5.5, item 1 or 4). Do not change unrelated tests.
- A destructive git step: show `git status` and the remote state, then wait.
- An idea outside MAP §6: add it to MAP §6 "Deferred" and do not start it.

## 8. Targeted checks

Use the smallest check that proves the task's Done-when.

| Change           | Targeted check                                                                                            |
| ---------------- | --------------------------------------------------------------------------------------------------------- |
| Money utility    | `npx vitest run tests/unit/utils/money.spec.ts`                                                           |
| Schema           | `npx vitest run <schema spec>`                                                                            |
| Migration        | `npx vitest run tests/unit/db/v3ToV4.spec.ts` and fixtures unchanged (`git diff -- tests/fixtures` empty) |
| Dexie            | `grep -n "version(" src/db/dexie.ts`                                                                      |
| Store            | `npx vitest run <store spec>`                                                                             |
| Component        | `npx vitest run <component spec>`                                                                         |
| FX and analytics | `npx vitest run tests/unit/utils/fx.spec.ts` plus the analytics spec                                      |
| Deletion         | `grep -rn "db.expenses" src`, each hit filtered or justified                                              |
| Build output     | `npm run build` and `ls dist`                                                                             |
| Device checklist | file exists at `docs/device-checks/<ID>.md` with numbered steps                                           |
| Docs             | fact compared with source                                                                                 |

## 9. Owner touchpoints

See MAP §9. The owner does not answer questions during a run. The owner reads `docs/evidence/` and the PR body instead of running commands.

## 10. Agent report

Final message, 25 lines or fewer, in this order:

```
STATUS: DONE | STOPPED | BLOCKED — <phase>
WHAT CHANGED: up to 3 bullets, each under 15 words
CHECKS: command | exit code | result
DEVICE CHECKS: H1/H2/H3 status: written | blocked
MERGE ORDER: branch names with PR numbers
NEEDS YOU: exact action and reason, or "None"
DEVIATIONS: where the plan contradicted the repo, or "None"
NEXT: next task ID and whether it is starting
```

Raw logs go to `docs/logs/<phase>.txt`. Link them; do not paste them.
