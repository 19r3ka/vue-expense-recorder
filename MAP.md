# MAP.md — vue-expense-recorder

**Status:** v3. Path A is the only scheduled work. Paths B and C are not scheduled and must not be started. The owner merges every PR. Execution rules are in `PROTOCOL.md` (v3).

## 1. Goal

A phone-first expense logger that works offline, records place and currency, syncs to a Pi over Tailscale, and backs up encrypted to Google Drive. Viewing and insights come after logging is reliable.

## 2. Locked decisions

1. The phone (PWA + IndexedDB) is the primary store and the only entry point. The laptop view is out of v1.
2. Entry is end-of-day batch logging. Each row: amount, currency (last used), category, place, optional note.
3. GPS is captured only if the entry is made within 5 minutes of the purchase. Otherwise no coordinates are stored.
4. Places are shared named records. Entries reference a place and may override its label. Free-text places are allowed. A map pin is optional.
5. Store `amount_original` and `currency`. Convert at compute time using a cached rate table keyed by (currency, date).
6. Categories: one fixed list in one file (`src/data/categories.ts`). Suggestions can only return labels from that list. The user approves each one.
7. Sync: append-only events. The phone pushes; the Pi is the replica. Conflicts: phone wins, and the losing version is kept in a conflicts table for later review.
8. Backups: nightly Pi dump, encrypted with `rclone crypt`, uploaded to Google Drive. Monthly restore test. The phone exports JSON with a `schema_version`.
9. Remove Firebase and VueFire. No hosted backend.
10. Lint and format: ESLint 9 (flat config) and Prettier. Biome is rejected (see §7).
11. One plan (this file), one accountable owner who merges. Agents execute scheduled tasks and do not coordinate with each other.
12. **Schema changes happen only in Path B1.** Path A characterizes the current v3 behavior and never bumps the Dexie version.
13. **Default for anything ambiguous is no change.** A file is kept, a behavior is preserved, and a tool stays as it is until an owner decision in §10 says otherwise.

## 3. Assumptions (change any of these)

- Base currency is XOF (§10 D1).
- The Pi stores data in SQLite.
- Spec-kit folders `specs/001`–`010` stay as history. This file replaces them as the plan.
- Feature 003 (granular ledger) is closed (decided in T0.4). Its remaining work is absorbed by P1 and P4.
- The old dashboard and analytics are hidden behind a flag in P4 and removed in P8.
- Path B and Path C are the consolidated-roadmap items. They are not scheduled.

## 4. Current state

Verified against the uploaded archive `vue-expense-recorder-main_20261224.zip` (2026-12-24). Items marked _(verify in A5)_ are re-checked by task A5.

**Dependencies (`package.json`)**

- Firebase and VueFire: absent from `package.json` and `src`. Removed (T0.2); `grep -rn -i "firebase\|vuefire" package.json src` prints nothing (verified 2026-12-24).
- Vuetify: not a dependency. `src/config/vuetify.ts` is an empty file (0 bytes).
- `uuid`: absent from `package.json`. `crypto.randomUUID()` is used.
- `zod` `^4.6.7`, `vue` `^3.5.48`, `vue-i18n` `^11.5.2`, `vite-plugin-pwa` `^2.0.0`, `eslint` `^9.39.5` (flat config `eslint.config.mjs` present, `.eslintrc.cjs` absent).
- `vite` `^5.1.6`. Upgrade is deferred (§6, Deferred).
- `dexie` `^4.2.1`. Schema work is B1.
- `tailwindcss`, `tailwindcss-animate`, `autoprefixer`, `postcss`, `@tailwindcss/postcss` are in `devDependencies` (T0.15).
- `radix-vue` and `reka-ui` remain in production dependencies and pull `defu` and `nanoid` into the production tree (deferred follow-up, §6).

**Hooks and scripts**

- `.husky/pre-commit` runs `lint-staged`. The post-commit hook runs `vitest --coverage` and `jscpd` _(verify in A6.1)_. The vitest coverage threshold is 80%, and coverage is below it, so the post-commit run exits 1 after the commit is already created.
- `npm run test:unit` is `vitest`. Without `run` it starts watch mode, so agents must use `npx vitest run`.
- `npm run lint` is `eslint . --max-warnings 0` (check only). `npm run format:check` is `prettier --check .`.

**Deployment**

- `deploy/expense-tracker-dev.service` runs Vite with `--host 0.0.0.0`, which listens on every interface.

**Data and storage**

- Dexie declares versions 1–3. No upgrade functions exist. Legacy records are repaired at read time by `sanitizeExpense` in `src/stores/expenses.ts`, which also fabricates line items.
- `ExpenseSchema` uses a float `amount`, a datetime `date`, a `userId`, and required `items`. This does not match the §5 target.
- The category enum is derived from `CATEGORIES` in `src/data/categories.ts` _(verify in A3.1)_.
- Settings (first run, default currency, last location) use `localStorage`, not Dexie.

**OCR and PWA**

- `public/tesseract/` holds the OCR assets (about 45 MB including relaxed-SIMD variants). Precache size is not yet measured (A4.3).

**Tests**

- Measured 2026-12-24 with `npx vitest run`: 27 test files, 144 tests, all passing. The v2 figure "87 tests across 14 files" is stale.

**Audit history (`docs/audit/2026-12-19-audit.json`)**

- 29 findings at the time of the audit. Reachability and dispositions are in `docs/audit.md`. Firebase, zod, vue, vue-i18n, and build-chain findings were handled by T0.2, T0.14, T0.14b, and T0.15.

**Not verified in this revision:** the Node version pinned by the CI deploy workflow (MAP §10 D9).

## 5. Data model (target, schema v4)

Target only. Implemented in B1, not in Path A.

```ts
type Expense = {
  id: string // uuid, generated on device
  version: number // increments on each edit
  created_at: string // ISO, when entered
  updated_at: string
  deleted_at: string | null // soft delete; syncs as a tombstone
  occurred_on: string // YYYY-MM-DD
  amount_original: number // minor units (integer)
  currency: string // ISO 4217
  category: Category // from the CATEGORIES constant
  category_source: 'manual' | 'rule' | 'model' | 'legacy'
  place_id: string | null
  place_label_override: string | null
  location: { lat: number; lng: number; source: 'gps' | 'pin' | 'legacy' } | null
  note: string | null
  items?: LineItem[] // optional
}
type Place = {
  id: string
  name: string
  lat: number | null
  lng: number | null
  radius_m: number
  updated_at: string
  deleted_at: string | null
}
type Rate = {
  currency: string
  date: string
  rate_to_base: number
  source: string
  fetched_at: string
}
```

## 6. Tasks

Only the phases below may be started, in order. Each phase is one PR. Inside a phase, each task is one commit, and the commit message starts with the task ID. The phase is done when every checkbox is ticked and the phase VERIFY passes (PROTOCOL §2, §3).

**Gate types**

- **AUTO:** the agent runs the phase to completion without stopping.
- **HUMAN:** the PR is opened and the owner performs a named check before merging. The agent does not wait for it and starts the next phase on top of this one.

### PR-00 — Plan amendment (owner merges first)

- [x] Replace `MAP.md` and `PROTOCOL.md` with v3 from this change. Done: PR #17 merged to `main`; decisions D1–D3 and D5–D9 answered 2026-12-24, D4 still pending a concrete IP (A6.2–A6.4).
  - _Done when:_ both files merged to `main`, and §10 decisions D2–D9 are answered (D4 may be answered later; see A6).
  - _Gate:_ owner merge.

### Path A — Stabilize & clean up

Phases are stacked. Each phase branch starts from the previous phase branch, not `main`. The owner merges the stack in order (PROTOCOL §5.7).

#### A0 — Baseline (PR: `docs: Path A baseline`, branch `cleanup/a0-baseline`)

Gate: AUTO. No application code changes.

- [x] **A0.1** Create branch from `main`. Confirm the working tree is clean and record the remote (done, PR #18).
  - _Done when:_ `git status --porcelain` prints nothing; the remote URL is in the PR body.
- [x] **A0.2** Install with `npm ci --ignore-scripts`, then run `npx husky` to install hooks (done, PR #18).
  - _Done when:_ exit 0; `node_modules/` exists; `git config core.hooksPath` points at `.husky`.
- [x] **A0.3** Record the baseline in `docs/decisions-a.md` under "Baseline": actual exit codes and counts for `npm run type-check`, `npx vitest run`, `npm run build`, `npm run lint`, `npm run format:check` (done, PR #18; baseline fix PR #19).
  - _Done when:_ the table has five rows with real results. Documented counts (11 lint, 3 format) are replaced by measured counts.
- [x] **A0.4** Run `npx knip --reporter compact > docs/knip-a.txt`. Record the knip version used. Do not add knip as a dependency (D9) (done, PR #18).
  - _Done when:_ `docs/knip-a.txt` is committed, and the PR changes no other tracked file.

_Phase VERIFY:_ `git diff --stat main` lists only files under `docs/`.

#### A1 — Dead code (PR: `chore: Path A dead code`, branch `cleanup/a1-dead-code`)

Gate: AUTO. Default for every file is KEEP. A file is deleted only if this list says so (D2 for `useErrorHandling.ts`).

- [x] **A1.1** Classify and record keep/delete for `ExpensesList.vue` (keep, B3), `BudgetSummaryCard.vue` (keep, B4), `useGeolocationMap.ts` (keep, B6) (done, PR #20).
  - _Done when:_ three lines in `docs/decisions-a.md`.
- [x] **A1.2** Delete `src/config/vuetify.ts` (done, PR #20).
  - _Done when:_ the file is gone; `npm run type-check` and `npm run build` exit 0.
- [x] **A1.3** Delete `dashboard/StatCard.vue`, `ScroogeGradeCard.vue`, `HealthScoreCard.vue`, `CategoryBreakdown.vue` (done, PR #20).
  - _Done when:_ `grep -rn "<Name>" src` returns no consumer for each; type-check and build exit 0.
- [x] **A1.4** Delete `map/MapMarker.vue` and `ui/ImagePreviewModal.vue` (done, PR #20).
  - _Done when:_ no consumer in `src`; type-check and build exit 0.
- [x] **A1.5** Delete `composables/useDateTimeFunctions.ts`, `useHealthCorrelation.ts`, `useScroogeIndex.ts` (done, PR #20).
  - _Done when:_ no consumer in `src`; type-check, `npx vitest run`, and build exit 0.
- [x] **A1.6** `composables/useErrorHandling.ts`: keep unless D2 says delete. Record the decision and the two TODOs in `docs/decisions-a.md` (done, PR #20).
  - _Done when:_ the decision line exists.

_Phase VERIFY:_ type-check, `npx vitest run`, build.

#### A2 — Lint, types, format (PR: `chore: Path A lint and types`, branch `cleanup/a2-lint-types-format`)

Gate: AUTO. No behavior change. Existing test assertions are not edited (PROTOCOL §4).

- [x] **A2.1** Replace every `@ts-ignore` in `src/` and `tests/` with a typed fix or `@ts-expect-error` plus a one-line reason (done, PR #21).
  - _Done when:_ `grep -rn "@ts-ignore" src tests` prints nothing; type-check exits 0.
- [x] **A2.2** Replace the two `: any` / `as any` usages with real types (done, PR #21).
  - _Done when:_ `grep -rn ": any\|as any" src` prints nothing; type-check exits 0.
- [x] **A2.3** Fix lint, one commit per file, in this order: `TransactionItem.vue`, `ExpenseMapCluster.vue`, `LocationPickerModal.vue`, `ExpenseFormNew.vue`, `SetupModal.vue`, `DashboardView.vue`. Remove unused imports and locals only (done, PR #21).
  - _Done when:_ `npx eslint <file> --max-warnings 0` exits 0 for each file.
- [x] **A2.4** Fix the Prettier parse problem in `tests/unit/utils/stringUtils.spec.ts` (done, PR #21).
  - _Done when:_ `npx prettier --check tests/unit/utils/stringUtils.spec.ts` exits 0.
- [x] **A2.5** Format every file `prettier --check .` reports, including `index.html` and `.prettierrc.json` if flagged (done, PR #21).
  - _Done when:_ `npm run format:check` exits 0.
- [x] **A2.6** Clear the remaining lint problems (T0.6a) (done, PR #21).
  - _Done when:_ `npm run lint` exits 0.

_Phase VERIFY:_ type-check, `npx vitest run`, build, lint, format:check.

#### A3 — Data characterization (PR: `test: Path A data characterization`, branch `cleanup/a3-data-characterization`)

Gate: AUTO. No schema change, no Dexie version bump, no change to legacy data semantics.

- [x] **A3.1** Verify one authoritative category list: `grep -rn "'Food'" src` matches only `src/data/categories.ts`, and `schemas/expense.schema.ts` derives from `CATEGORIES`. Record the evidence (done, PR #22).
  - _Done when:_ the evidence is in `docs/decisions-a.md`. No schema rewrite is made unless a second list is found and removed.
- [x] **A3.2** Export `DEFAULT_CATEGORY = 'Other'` from `src/data/categories.ts`. Use it in `src/stores/expenses.ts` (done, PR #22).
  - _Done when:_ `grep -n "'Other'" src/stores/expenses.ts` prints nothing; `npx vitest run` exits 0.
- [x] **A3.3** Record that the `'Other'` in `src/stores/analytics.ts` is a chart bucket label and is kept (done, PR #22).
  - _Done when:_ the decision line exists.
- [x] **A3.4** Move `sanitizeExpense` from `src/stores/expenses.ts` to `src/utils/sanitizeExpense.ts` and re-import it. The function body is byte-identical to the original (done, PR #22).
  - _Done when:_ type-check, `npx vitest run`, and build exit 0; a diff of the body shows no change.
- [x] **A3.5** Add `tests/fixtures/legacy-expenses.json` (three records: valid, legacy with items, legacy without items) and `tests/unit/utils/sanitizeExpense.spec.ts`. Assert the current output (done, PR #22).
  - _Done when:_ `npx vitest run tests/unit/utils/sanitizeExpense.spec.ts` exits 0 on unchanged logic.
- [x] **A3.6** Add a comment above the fabrication branch in `sanitizeExpense.ts`. It states that line items are fabricated and points to B1 (done, PR #22).
  - _Done when:_ the comment exists and A3.5 still passes.
- [x] **A3.7** Record the current Dexie v3 structure (stores, indexes, declared versions, absence of upgrade functions) in `docs/decisions-a.md` (done, PR #22).
  - _Done when:_ the snapshot is recorded; `grep -n "version(" src/db/dexie.ts` output matches the snapshot.

_Phase VERIFY:_ type-check, `npx vitest run`, build.

#### A4 — OCR and PWA precache (PR: `chore: Path A OCR precache`, branch `cleanup/a4-ocr-pwa`)

Gate: **HUMAN at merge.** Required check: offline OCR smoke test on one Android or iOS device (A4.5). The PR stays open until the owner records the result.

- [x] **A4.1** Read `src/composables/useOCR.ts`. Record in `docs/decisions-a.md` the `createWorker` options (or their absence), the `corePath`, `langPath`, and worker location, and whether assets come from `public/tesseract` or a CDN. Include line numbers (done, PR #23).
  - _Done when:_ the finding is recorded with line numbers.
- [x] **A4.2** Read the `VitePWA` workbox block in `vite.config.ts`. Record every `additionalManifestEntries` and `globPatterns` entry that matches `tesseract` or `public/` (done, PR #23).
  - _Done when:_ the list is recorded.
- [x] **A4.3** Run `npm run build`. From `dist/`, count the precache entries, sum their sizes, and sum the Tesseract share. Record the numbers. Do not reuse the old 58 / 46.5 MiB figure (done, PR #23).
  - _Done when:_ the numbers are in `docs/decisions-a.md`.
- [x] **A4.4** Only if D3 = approve: add the narrowest `globIgnores` for the Tesseract bulk assets. If D3 = defer, skip and record "skipped per D3" (done, PR #23).
  - _Done when (if approved):_ build exits 0; the new precache list has no `tesseract` entries; a before/after diff of the precache list shows no other application asset removed.
- [x] **A4.5** Automated: add a worker-initialization test if the existing test setup supports it. If it does not, record "not feasible" with the reason. Human: fresh load, go offline, capture a receipt, confirm OCR text appears. Record device, OS, and result in the PR (done, PR #23).
  - _Done when:_ the device result is recorded. A failed result blocks the merge.

_Phase VERIFY:_ build, `npx vitest run`, and the A4.5 device result.

#### A5 — Documentation reconciliation (PR: `docs: Path A reconciliation`, branch `cleanup/a5-docs`)

Gate: AUTO. Documentation states verified facts only. Planned facts are not written as current facts.

- [x] **A5.1** Check the Firebase claim: `grep -rn -i "firebase\|vuefire" package.json src` prints nothing. Update MAP §4 to match (done, PR #24).
  - _Done when:_ grep prints nothing; MAP §4 contains no sentence saying Firebase is installed.
- [x] **A5.2** Check the statuses in MAP §6 against the repository. Run `ls AGENTS.md`. If absent, remove the references to it (done, PR #24).
  - _Done when:_ no status in MAP §6 contradicts the repository, and no reference to a missing file remains. Do not create `AGENTS.md`.
- [x] **A5.3** Measure the test count with `npx vitest run` and record the file and test counts in MAP §4 (done, PR #24).
  - _Done when:_ MAP §4 uses the measured numbers.
- [x] **A5.4** For every `npm run <x>` in `README.md`, confirm `<x>` exists in `package.json` (done, PR #24).
  - _Done when:_ every referenced script exists, or the README line is corrected.
- [x] **A5.5** Compare every row of the PROTOCOL §1 table with `package.json` (done, PR #24).
  - _Done when:_ each row matches, or is corrected.
- [x] **A5.6** Update `docs/versions.md` and `docs/lint-baseline.md` with the A0.3 and A2.6 measurements, with a date (done, PR #24).
  - _Done when:_ the numbers match the A0.3 and A2.6 results.

_Phase VERIFY:_ `npm run format:check`.

#### A6 — Hooks and dev-server exposure (PR: `chore: Path A hooks and dev server`, branch `cleanup/a6-hooks-service`)

Gate: **HUMAN at merge** (A6.4, Pi listener check). Requires D4 to be answered. If D4 is unanswered, the agent completes A6.1 only, records "A6.2–A6.4 blocked on D4", and stops. Phases A0–A5 are already complete on their branches.

- [x] **A6.1** Move `npx vitest run` and `npx jscpd` out of `.husky/post-commit` into `.husky/pre-push` (per D5 and D6). Post-commit keeps only what D5 allows (done, PR #25).
  - _Done when:_ `grep -n "vitest\|jscpd" .husky/post-commit` prints nothing; `sh .husky/pre-push` exits 0 when run manually; a test commit runs no test or jscpd step.
- [x] **A6.2** Read the D4 answer and record it in MAP §10 (done, PR #25).
  - _Done when:_ the bind address is recorded.
- [x] **A6.3** Set `--host` in `deploy/expense-tracker-dev.service` to the D4 value (done, PR #25).
  - _Done when:_ `grep -n "host" deploy/expense-tracker-dev.service` shows the D4 value and no `0.0.0.0`. If `systemd-analyze` is available, `systemd-analyze verify deploy/expense-tracker-dev.service` exits 0; otherwise record "not run".
- [x] **A6.4** Owner, on the Pi: `sudo systemctl daemon-reload && sudo systemctl restart expense-tracker-dev.service && ss -ltn | grep 5173`. Paste the output in the PR (done, PR #25).
  - _Done when:_ the listener is bound only to the D4 address. Gate: owner check before merge.

_Phase VERIFY:_ `sh .husky/pre-push`, format:check.

#### A7 — Closure (PR: `docs: Path A closure`, branch `cleanup/a7-closure`)

Gate: AUTO, then owner merges the whole stack.

- [x] **A7.1** Run the five-command gate: `npm run type-check && npx vitest run && npm run build && npm run lint && npm run format:check` (done, PR #26).
  - _Done when:_ all five exit 0.
- [x] **A7.2** Compare the A0.3 table with the A7.1 results (done, PR #26).
  - _Done when:_ no command regressed; any exception is listed with an owner decision.
- [x] **A7.3** Update MAP §6: each Path A task marked done with its PR number. Set MAP §9 to "None" (done, PR #26).
  - _Done when:_ every A-task has a status and a PR link.

**Path A is complete when `main` passes the A7.1 gate and the A4 and A6 HUMAN checks are recorded.**

### Deferred — not scheduled, do not start

These items are out of Path A. Each becomes its own phase only after the owner schedules it.

| Item                                           | Source                             | Reason deferred                                              |
| ---------------------------------------------- | ---------------------------------- | ------------------------------------------------------------ |
| T0.10 Vite 5 to latest major                   | v2 P0                              | Tool change; needs compatibility evidence (PROTOCOL §6)      |
| T0.12 TypeScript 7 / vue-tsc feasibility       | v2 P0                              | Research only; no Path A dependency                          |
| T0.13 Oxlint for JS/TS                         | v2 P0                              | Conditional on benchmark threshold (D6 in v2); not scheduled |
| T0.14 follow-up: `defu`, `nanoid` in prod tree | v2 P0 (via `radix-vue`, `reka-ui`) | Changes runtime bundle hash; needs its own bundle check      |
| CI Node version alignment (20 vs 24)           | v2 §10 item 11                     | Owner-controlled CI                                          |
| B1 schema v4 and Dexie migration               | v2 P1 (T1.1–T1.6)                  | Path B; characterization in A3 is the prerequisite           |
| P2 Places (T2.1–T2.3)                          | v2 P2                              | Path B                                                       |
| P3 Batch logger (T3.1–T3.4)                    | v2 P3                              | Path B                                                       |
| P4 View (T4.1–T4.3)                            | v2 P4                              | Path B                                                       |
| P5 Sync to Pi (T5.1–T5.5)                      | v2 P5                              | Path C                                                       |
| P6 Backups (T6.1–T6.3)                         | v2 P6                              | Path C                                                       |
| P7 Suggestions (T7.1–T7.3)                     | v2 P7                              | Path B/C                                                     |
| P8 Insights (deferred)                         | v2 P8                              | Starts only after P5 has run for 4 weeks                     |

The full acceptance criteria for the items above are in the v2 MAP (git history of this file) and are restored when the item is scheduled.

**Completed items carried from v2 P0** (verified in `package.json` unless noted): T0.1 (PR #2), T0.2 (Firebase/VueFire absent), T0.4 (feature 003 closed), T0.5 (audit recorded), T0.6 (ESLint 9 flat config), T0.7 (lint cost measured), T0.8 (dependency audit recorded), T0.9 (`vite-plugin-pwa` `^2.0.0`), T0.14 (`zod`, `vue` patched; `uuid` removed), T0.14b (`vue-i18n` `^11.5.2`), T0.15 (build tooling in devDependencies).

**Carried into Path A:** T0.3 (verify in A3.1), T0.6a (A2.6), T0.11 (A4).

## 7. Tool decisions

**Rule.** A tool changes only if one of these holds:

- **Must:** the tool is end-of-life, insecure, or blocks the baseline. The change is scheduled and does not wait for benchmarks.
- **May:** a benchmark or an advisory shows a measured gain with acceptable risk. The evidence goes in `docs/` before the PR, and the owner says "go".

Every tool change is one task in §6 with its own acceptance criteria. Tool changes are never bundled with feature work. No tool changes are scheduled in Path A except removals and moves that the Path A tasks name explicitly.

| Tool                         | Current                      | Decision                                 | Task / phase     |
| ---------------------------- | ---------------------------- | ---------------------------------------- | ---------------- |
| ESLint                       | 9.x flat config              | **Keep**                                 | A2               |
| Prettier                     | 3.x                          | **Keep**                                 | A2, A5           |
| `eslint-plugin-vue`          | 9.x                          | **Keep** (covers `.vue` templates)       | A2               |
| Oxlint (JS/TS)               | not installed                | **Deferred** (conditional, §6)           | —                |
| `oxlint-vue`                 | 0.3.2                        | **Not adopted** (early stage)            | —                |
| Oxfmt                        | not installed                | **Not scheduled**                        | —                |
| Biome                        | not installed                | **Rejected** (experimental Vue)          | —                |
| `vue-tsc`                    | per `package.json`           | **Keep**                                 | A2               |
| TypeScript 7 (Go)            | not installed                | **Evaluate later, do not migrate**       | Deferred         |
| Vite                         | `^5.1.6`                     | **Keep in Path A**; upgrade deferred     | Deferred (T0.10) |
| Vitest                       | per `package.json`           | **Keep**; run with `npx vitest run`      | A3, A7           |
| `vite-plugin-pwa`            | `^2.0.0`                     | **Done**                                 | —                |
| `zod`                        | `^4.6.7`                     | **Done**                                 | —                |
| `vue`                        | `^3.5.48`                    | **Done**                                 | —                |
| `vue-i18n`                   | `^11.5.2`                    | **Done**                                 | —                |
| `uuid`                       | absent                       | **Done** (removed)                       | —                |
| Build tooling                | in `devDependencies`         | **Done**                                 | —                |
| Tesseract WASM               | ~45 MB in `public/tesseract` | **Measure, then decide** (D3)            | A4               |
| Firebase, VueFire            | absent                       | **Done** (removed)                       | —                |
| Dexie                        | `^4.2.1`                     | **Keep**; schema work in B1              | B1               |
| size-limit                   | not installed                | **Adopt in CI** (owner)                  | Deferred         |
| gitleaks, knip               | knip run via `npx` (A0.4)    | **knip: report only**; gitleaks owner CI | A0, owner        |
| codeknit, repomix, gitingest | not installed                | **Not adopted**                          | —                |

## 8. Execution

See `PROTOCOL.md` (v3). Each phase follows the session and finish steps there.

## 9. Blockers

None

## 10. Open decisions

Answer these in one message before the agent starts Path A. Each item lists the default used if there is no answer. Answered items are recorded in this section, not removed.

| ID  | Decision                                                                                                                    | Options                                                            | Default if unanswered       | Needed by      |
| --- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | --------------------------- | -------------- |
| D1  | Base currency                                                                                                               | XOF (confirm) / other                                              | XOF                         | Not blocking   |
| D2  | `useErrorHandling.ts` (two TODOs)                                                                                           | keep / delete                                                      | **keep**                    | A1.6           |
| D3  | Exclude Tesseract bulk assets from PWA precache (A4.4)                                                                      | approve (conditional on A4.5 device pass) / defer                  | **defer**                   | A4.4           |
| D4  | Dev-server bind address (A6.3)                                                                                              | localhost / LAN IP / Tailscale IP (state the IP)                   | **none; A6.2–A6.4 blocked** | A6             |
| D5  | Move `vitest` and `jscpd` from `post-commit` to `pre-push`                                                                  | approve / keep                                                     | **approve**                 | A6.1           |
| D6  | `pre-push` runs `npx vitest run` without the coverage threshold; the 80% threshold stays in config for later CI enforcement | approve / keep threshold on push                                   | **approve**                 | A6.1           |
| D7  | ESLint type-aware rules (`recommendedTypeChecked`)                                                                          | off / on in pre-commit / on in CI                                  | **off**                     | A2 (unchanged) |
| D8  | Merge style for phase PRs                                                                                                   | merge commit (keeps task commits) / squash                         | **merge commit**            | A7.4           |
| D9  | knip version and use                                                                                                        | `npx` at recorded version, no devDependency / add as devDependency | **`npx`, no devDependency** | A0.4           |

**Answered (owner, 2026-12-24):** D1 = XOF; D2 = keep; D3 = defer; D4 = `localhost`; D5 = approve; D6 = approve; D7 = off; D8 = merge commits; D9 = `npx`, no devDependency.

**Closed by v3:** v2 §10 items 1 (feature 003 closed), 8 (`vue-i18n` upgrade approved), and 9 (P0 run order approved). v2 item 4 (type-aware ESLint) is now D7. v2 item 5 (post-commit contents) is now D5 and D6. v2 item 2 (base currency) is now D1.

**Deferred decisions** (not Path A; recorded so they are not lost): old-dashboard deletion in P8 (v2 item 3); Oxlint threshold and parity (v2 items 6 and 12); Vite target version (v2 item 7); CI Node 20 vs local Node 24 (v2 item 11); `npm install` postinstall slowness before relying on it in CI.
