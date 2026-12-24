# PROTOCOL.md — brownfield execution protocol (v3)

**Scope:** `vue-expense-recorder`. The plan is in `MAP.md`. This file defines how work is done.

**What changed from v2:** one PR per phase (not per task); tasks are commits inside a phase; phases are stacked; the agent does not stop at AUTO gates; human checks are limited to named HUMAN gates; ambiguous items default to no change; owner decisions are answered once, up front.

## 0. Principles

1. **Automate everything deterministic.** Formatting, linting, types, tests, build, bundle size, secret scanning, and dependency audit run as tools, never as AI work.
2. **AI only for non-deterministic work:** runtime category suggestions (MAP T7.2) and drafted code inside a phase contract. Humans decide invariants and merges.
3. **One phase, one branch, one PR.** Each task inside a phase is one commit, with the task ID at the start of the message. The owner merges. Agents never merge and never edit CI.
4. **Bounded slices.** No module rewrites in one pass.
5. **Only scheduled work.** Start only phases listed in MAP §6, in order. Tool changes follow MAP §7. Anything else goes to MAP §10 as a decision and is not started.
6. **Safe defaults.** When a decision is unanswered, the default in MAP §10 applies. The default is always "no change".
7. **Minimal owner contact.** The owner acts only at: PR-00 merge, one answer to MAP §10, each phase merge, and the named HUMAN checks.

## 1. Pinned tooling

Versions are authoritative in `package.json` and `package-lock.json`. Do not change a version outside a phase that is scheduled for it.

| Tool                                                                                | Version (per `package.json`)                                          | Role                                                             |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Node                                                                                | 24.x (local); CI alignment deferred (MAP §10 deferred items)          | runtime                                                          |
| Vue 3, Vite, TypeScript                                                             | `vue ^3.5.48`, `vite ^5.1.6`, `typescript ~5.4.0`                     | framework, bundler, language                                     |
| `vue-tsc`                                                                           | per `package.json`                                                    | type-check (`npm run type-check`)                                |
| ESLint 9 (flat), `typescript-eslint`, `eslint-plugin-vue`, `eslint-config-prettier` | `eslint ^9.39.5`                                                      | lint (`eslint.config.mjs`)                                       |
| Prettier 3                                                                          | `prettier ^3.2.5`                                                     | format                                                           |
| husky, lint-staged                                                                  | per `package.json`                                                    | git hooks                                                        |
| Dexie                                                                               | `dexie ^4.2.1`                                                        | IndexedDB; schema changes only in B1                             |
| vite-plugin-pwa                                                                     | `^2.0.0`                                                              | PWA, precache                                                    |
| Vitest                                                                              | `vitest ^4.0.16`                                                      | unit tests; run as `npx vitest run`                              |
| size-limit                                                                          | not installed                                                         | bundle budget, owner CI (deferred)                               |
| gitleaks                                                                            | not installed                                                         | secret scanning, owner CI (deferred)                             |
| knip                                                                                | run via `npx` at the version recorded in `docs/decisions-a.md` (A0.4) | dead-code report; never auto-applied; not a dependency in Path A |

**Test command rule.** `npm run test:unit` runs `vitest` in watch mode in a terminal. Always use `npx vitest run` in agent and gate commands.

Not in the stack: Biome, Firebase, VueFire, Python tooling (ruff, vulture, mypy, pytest), lefthook, pre-commit, repomix, gitingest. `codeknit` may be used once for planning, never as a gate.

## 2. Gates

**Gate A: pre-commit (husky, lint-staged).** eslint and prettier on staged files. Blocks the commit on failure.

**Gate B: baseline, once per phase, before its first task.**

```
npm run type-check
npx vitest run
npm run build
```

All three must pass on the phase's starting branch. If any fails, the only allowed work is fixing the baseline. A0 records the baseline; it does not fix it.

**Gate C: CI (owner-controlled, deferred).** `npm run lint`, `npm run format:check`, type-check, unit tests, build, `size-limit`, `gitleaks detect`, and `npm audit --omit=dev`. CI is not changed in Path A.

**Gate D: dead code (periodic).** A `knip` report goes into a PR (A0.4). A human removes what is confirmed unused. Nothing is deleted automatically.

**Gate E: phase VERIFY.** Each phase ends with the VERIFY listed in MAP §6. Run it once at the end of the phase, not after each task. The full five-command gate runs only at A7.

**Gate H: HUMAN gate.** Declared in MAP §6 for A4 (device OCR test) and A6 (Pi listener check). The PR is opened with the check listed. The owner performs the check and records the result before merging. The agent does not wait for it (see §5.7).

## 3. Phase contract

Every phase PR states, in its body:

- `PHASE`: the MAP ID, for example `A2`.
- `TASKS`: the task IDs with their checkboxes ticked and the evidence for each "Done when".
- `ALLOWED_FILES`: explicit paths for the phase. Nothing else changes.
- `INVARIANTS`: public signatures, Dexie version (unchanged in Path A), export format (not implemented in Path A), and existing test assertions that must not change.
- `VERIFY`: the phase VERIFY from MAP §6, with exit codes.
- `GATE`: AUTO, or HUMAN with the named check.

Each commit message: `A2.3: fix lint in TransactionItem.vue`. The body states the "Done when" check and its result.

## 4. Characterization rule

Before changing behavior, add tests that pin the current behavior of the touched code. Never edit an existing test assertion without owner approval. Never weaken a failing test to get green.

## 5. Execution loop (agent)

### 5.1 Start of phase

1. Read `MAP.md` §2 (locked decisions), the phase in §6, §9 (blockers), and §10 (decisions).
2. Check the phase's required decisions. A4.4 needs D3. A6.2–A6.4 need D4. If the phase's required decision is unanswered, use its default. For A6 with D4 unanswered, complete A6.1 only and stop (§5.6).
3. Create the branch from the previous phase branch (or from `main` for A0):
   `git switch <previous-phase-branch> && git switch -c <type>/a<N>-<slug>`.
   `<type>` is one of `docs`, `chore`, `test`, `fix`, `refactor`, `feat`. Never work on `main` or `master`.
4. Run Gate B once.

### 5.2 Per task

1. Implement the task within `ALLOWED_FILES`.
2. Run the task's targeted check from §8 of this file (not the full suite).
3. Commit with the task ID (§3).

### 5.3 End of phase

1. Run Gate E (phase VERIFY) once.
2. Push the branch.
3. Open the PR with the §3 body. Mark it `HUMAN: <check>` if the phase has a HUMAN gate.
4. Start the next phase from this branch (§5.1). Do not wait for the merge.

### 5.4 HUMAN gate handling

A HUMAN-gate PR stays open until the owner records the result in the PR. The agent continues with the next phase on top of this branch. If the owner reports a failure, the agent fixes it on this branch as a new commit, reruns Gate E, and pushes. The PR is not reopened or rewritten.

### 5.5 Stop conditions

The agent stops and reports only for these:

1. Gate B fails at A0 (record it; do not fix in A0 unless the failure blocks the baseline).
2. A file outside `ALLOWED_FILES` must change. Add one line to MAP §9 and stop.
3. A destructive git step is needed (`reset --hard`, force push, branch delete). Show `git status` and the remote state, then wait for "go".
4. A required decision's default is not acceptable for the task (for example, D4 is needed and unanswered).
5. Gate E fails twice on the same change (§7).

Any other ambiguity uses the default in MAP §10 and is recorded in `docs/decisions-a.md`.

### 5.6 Blocked phase

If a phase cannot proceed because a decision is unanswered, the agent completes the parts that do not depend on it, records the blocked items in MAP §9, opens the PR for the completed part, and stops. The rest of Path A is not affected unless a later phase depends on it.

### 5.7 Stacking and merges

- Phases A0 through A7 form one stack: A0 ← A1 ← A2 ← A3 ← A4 ← A5 ← A6 ← A7.
- The owner merges the stack in order, using merge commits (D8), so task commits remain in `main`'s history.
- HUMAN-gate PRs are merged only after their check is recorded. A later phase cannot merge before an earlier one.

## 6. Tool change rule

A task that changes a tool, a major version, or a formatter or linter setting must:

1. Cite its MAP §7 row, which states whether the change is a Must or a May.
2. For a May: have the evidence file in `docs/` committed in the same phase or an earlier one, and get owner "go" against the threshold in MAP §10.
3. Keep the tool change separate from feature work, in its own phase PR.
4. Record what changed and how to revert it in `docs/versions.md`.

Path A tool changes are limited to removals and moves named explicitly in MAP §6 (for example, removing dead configuration, moving hooks). No version upgrades are scheduled in Path A.

## 7. Failure handling

- Gate E or a targeted check fails twice on the same change: revert the file (`git checkout -- <file>`), split the task in half, and retry.
- A file outside `ALLOWED_FILES` must change: stop (§5.5).
- Any destructive git step: show `git status` and the remote state first, then wait for "go".
- A new idea or tool that is not in MAP §6 or §7: add it to MAP §10 as a deferred decision. Do not start it.
- A HUMAN check fails: fix on the same branch (§5.4).

## 8. Targeted checks

Use the smallest check that proves the task's "Done when". Full gates run only at phase VERIFY and at A7.

| Change type            | Targeted check                                             |
| ---------------------- | ---------------------------------------------------------- |
| File deletion          | `grep -rn "<Name>" src` (no consumer) + type-check + build |
| Type correction        | type-check + `npx eslint <file> --max-warnings 0`          |
| Formatting             | `npx prettier --check <file>`                              |
| Store or util behavior | `npx vitest run <spec>`                                    |
| Characterization tests | `npx vitest run <spec>`                                    |
| Dexie inspection       | `grep -n "version(" src/db/dexie.ts` (read-only)           |
| PWA config             | `npm run build` + precache list inspection                 |
| OCR                    | worker test where feasible + HUMAN device check            |
| Documentation          | script, version, and fact comparison against source        |
| Git hooks              | `sh .husky/<hook>` run manually                            |
| Systemd unit           | `systemd-analyze verify` if available; else "not run"      |

## 9. Owner touchpoints

The complete list of owner actions in Path A:

1. Merge PR-00 (plan amendment).
2. Answer MAP §10 in one message (D2–D9; D4 may come later).
3. Perform the A4 device OCR check and record it in the PR.
4. Perform the A6 Pi listener check and record it in the PR.
5. Merge the phase stack A0–A7 in order (merge commits).

Nothing else requires owner time during a phase.

## 10. Notes outside Path A

- `npm install` takes about 6 minutes, probably because of a postinstall step. `npm ci --ignore-scripts` takes about 73 seconds. Investigate before relying on `npm install` in CI (owner CI).
- The git hooks are not installed by `npm ci --ignore-scripts`. Run `npx husky` after install (A0.2).
