# MAP.md — vue-expense-recorder

**Status:** v2 draft. The owner merges changes to this file. Execution rules are in `PROTOCOL.md`.

## 1. Goal

A phone-first expense logger that works offline, records place and currency, syncs to a Pi over Tailscale, and backs up encrypted to Google Drive. Viewing and insights come after logging is reliable.

## 2. Locked decisions

1. The phone (PWA + IndexedDB) is the primary store and the only entry point. The laptop view is out of v1.
2. Entry is end-of-day batch logging. Each row: amount, currency (last used), category, place, optional note.
3. GPS is captured only if the entry is made within 5 minutes of the purchase. Otherwise no coordinates are stored.
4. Places are shared named records. Entries reference a place and may override its label. Free-text places are allowed. A map pin is optional.
5. Store `amount_original` and `currency`. Convert at compute time using a cached rate table keyed by (currency, date).
6. Categories: one fixed list in one file. Suggestions can only return labels from that list. The user approves each one.
7. Sync: append-only events. The phone pushes; the Pi is the replica. Conflicts: phone wins, and the losing version is kept in a conflicts table for later review.
8. Backups: nightly Pi dump, encrypted with `rclone crypt`, uploaded to Google Drive. Monthly restore test. The phone exports JSON with a `schema_version`.
9. Remove Firebase and VueFire. No hosted backend.
10. Lint and format: ESLint 9 (flat config) and Prettier. Biome is rejected (see §7).
11. One plan (this file), one accountable owner who merges. Agents and juniors execute scheduled tasks and do not coordinate with each other.

## 3. Assumptions (change any of these)

- Base currency is XOF.
- The Pi stores data in SQLite.
- Spec-kit folders `specs/001`–`010` stay as history. This file replaces them as the plan.
- Feature 003 (granular ledger, 6 of 24 tasks done) is closed (decided in T0.4). Its remaining work is absorbed by P1 and P4.
- The old dashboard and analytics are hidden behind a flag in P4 and removed in P8.

## 4. Current state (from `main` @ `3dafc11`, after T0.1)

- 87 unit tests pass across 14 files.
- **Baseline passes:** `npm run type-check`, `npm run test:unit`, and `npm run build` pass on `main` after T0.1 fixed the `src/views/DashboardView.vue` narrowing error.
- ESLint 8.57 on a legacy `.eslintrc.cjs` (end-of-life). The `lint` script uses `--ext` and `--fix`, so it rewrites files and can't serve as a check.
- Prettier configured in `.prettierrc.json`; `format` script covers only `src/`.
- Firebase and VueFire are installed but unused in `src`.
- `src/config/vuetify.ts` is an empty file and nothing imports it.
- `vite-plugin-pwa` is `^1.2.0` in `package.json`.
- Tesseract OCR assets (about 45 MB, including relaxed-SIMD variants) are in `public/tesseract`.
- The category enum is defined in two files.
- Expense `items` is required (min 1). Location stores raw lat/lng plus a reverse-geocoded label.
- No sync, no rate cache, no backup.
- `npm install` takes about 6 minutes, probably because of a postinstall step. `npm ci --ignore-scripts` takes about 73 seconds.
- **Audit (`audit.json`, from pidev):** 29 findings (2 critical, 12 high, 15 moderate) across 1,052 dependencies (196 prod, 857 dev, 97 optional). The earlier figure of 76 came from a different run and is superseded.
- **Reachability (graph walk from the lockfile's production `dependencies`):** 15 findings come only through `firebase` and `vuefire`, which T0.2 removes. 14 remain: `zod`, `vue` and `@vue/server-renderer`, `vue-i18n` and `@intlify/*`, `uuid`, and the build chain (`postcss`, `nanoid`, `browserslist`, `baseline-browser-mapping`, `defu`, `source-map-js`).
- **Build tools declared as runtime dependencies:** `tailwindcss`, `tailwindcss-animate`, `autoprefixer`, and `postcss` sit in `dependencies`, which pulls their advisories into the production audit scope.
- Versions in `audit.json` match the lockfile in the uploaded archive (`main` @ `9e293ba`).

## 5. Data model (target, schema v4)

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

Only tasks listed here may be started, in the order shown within each phase. Consecutive tasks share one branch and one PR (PROTOCOL §0.3); do not open or wait for a PR per micro-task. A task is done when its acceptance criteria are met and the baseline passes (PROTOCOL §2). Tasks that change a tool must also satisfy §7.

**P0 — Stabilize and modernize tooling**

Run order within P0: T0.1, T0.2, T0.3, T0.4, T0.5, T0.14, T0.15, T0.14b, T0.6, T0.7, T0.8, T0.9, T0.10, T0.11, T0.12, T0.13, T0.6a.

- **T0.1** Fix the `DashboardView.vue` narrowing error. Capture `expense.location` into a `const` after the null check, and use that constant inside the callbacks. _Accept:_ `npm run type-check` and `npm run build` pass. _Status:_ done (PR #2, merged 2026-12-19).
- **T0.2** Remove `firebase` and `vuefire` from `package.json`. _Accept:_ `grep -r firebase src` is empty, the baseline passes, and the re-audit no longer lists `firebase`, `@firebase/*`, `@grpc/grpc-js`, `protobufjs`, `undici`, `@fastify/busboy`, or `websocket-driver` (15 findings, see §4).
- **T0.3** Make `CATEGORIES` the single source. Derive the schema enum from it. _Accept:_ one definition; tests pass.
- **T0.4** Owner decides: finish or close feature 003. _Accept:_ decision recorded in §3 and §10. _Status:_ done — closed (§3, §10 item 1).
- **T0.5** Record the audit. Commit `audit.json` to `docs/audit/2026-12-19-audit.json` and write `docs/audit.md` with the reachability table from §4. No `npm audit fix` in this PR. _Accept:_ both files exist, and every finding in the audit appears in the table with its status (removed by T0.2, fixed by T0.14, T0.14b, or T0.15, or accepted with a reason). _Status:_ done — `docs/audit/2026-12-19-audit.json`, `docs/audit.md`.
- **T0.14** Patch runtime dependencies (Must). Within-range security patches for packages that ship to the browser.
  - `zod` 4.2.1 to 4.6.7 (the advisory covers below 4.6.6). `vue` 3.5.26 to 3.5.48 (covers up to 3.5.41). Replace `uuid` with `crypto.randomUUID()` at its one call site, then remove the dependency.
  - `ALLOWED_FILES`: `package.json`, `package-lock.json`, `src/composables/useImageCompression.ts`
  - `INVARIANTS`: schema validation behavior in `expense.schema.ts` and `receipt.schema.ts` is unchanged; IDs remain v4 UUID strings; existing tests are unchanged.
  - _Accept:_ `npm audit --omit=dev` no longer lists `zod`, `vue`, `@vue/server-renderer`, or `uuid`; the baseline passes. `crypto.randomUUID()` needs a secure context (HTTPS or localhost). The app already uses it elsewhere, so this adds no new constraint.
  - _Follow-up from T0.15:_ `radix-vue` and `reka-ui` pull `defu` and `nanoid` into the production tree. Updating them changes the runtime JS bundle hash, so it belongs in a runtime-dependency follow-up with its own bundle check.
- **T0.14b** Upgrade `vue-i18n` from 9 to 11 (Must, major). _Approved by owner._ The advisory range covers every 9.x release; by execution time the audit range extended through 11.4.21, so the patched 11.5.2 release was selected. Treat as a major upgrade in its own PR.
  - `ALLOWED_FILES`: `package.json`, `package-lock.json`, `src/config/i18n.ts`, `src/plugins/i18n.ts`, and any file the v11 migration guide requires. The PR lists them, and the owner approves the list.
  - `INVARIANTS`: the `en` and `fr` locales load; message keys are unchanged; existing tests are unchanged.
  - _Accept:_ `npm audit --omit=dev` no longer lists `vue-i18n` or `@intlify/*`; the baseline passes; in a manual check, switching language renders expense labels in both locales.
  - _Status:_ done — `vue-i18n` ^11.5.2; audit clear of `vue-i18n`/`@intlify/*`; en/fr labels verified.
- **T0.15** Build-tool hygiene (May). Move build-only packages to `devDependencies`, then apply non-forced audit fixes to the build chain.

  - Move `tailwindcss`, `tailwindcss-animate`, `autoprefixer`, and `postcss` to `devDependencies`. Then run `npm audit fix` without `--force`, which covers `browserslist`, `baseline-browser-mapping`, `nanoid`, `defu`, `source-map-js`, and `postcss`.
  - `ALLOWED_FILES`: `package.json`, `package-lock.json`
  - `INVARIANTS`: `npm run build` produces the same JS bundle hash as before. Any CSS output change is reviewed and attached to the PR, because PostCSS and Tailwind version changes can alter the generated CSS.
  - _Accept:_ `npm audit --omit=dev` lists none of the build-chain packages. If a package still appears there, `npm ls <pkg> --omit=dev` shows which runtime dependency pulls it in, and that dependency moves to T0.14.
  - _Status:_ done — `tailwindcss`, `tailwindcss-animate`, `autoprefixer`, `postcss` moved to dev; `browserslist`, `baseline-browser-mapping`, `postcss`, `source-map-js` updated. `defu`/`nanoid` remain in the production tree via `radix-vue`/`reka-ui` and were deferred to the T0.14 follow-up to preserve the JS bundle hash. JS/CSS hashes unchanged.

- **T0.6** Migrate ESLint to version 9 flat config and set up Prettier. _Accept:_ `npm run lint` and `npm run format:check` run and report their results. Existing findings are recorded in `docs/lint-baseline.md`, not fixed here. No changes under `src/` or `tests/`. _Status:_ done — `docs/lint-baseline.md` (11 lint problems, 3 format findings).
  - `ALLOWED_FILES`: `package.json`, `package-lock.json`, `eslint.config.mjs` (new), `.eslintrc.cjs` (delete), `.eslintignore` (delete), `.prettierrc.json`, `.prettierignore`, `docs/lint-baseline.md` (new)
  - `INVARIANTS`: `type-check`, `test:unit`, and `build` behave as before; `lint-staged` still runs eslint and prettier on staged files.
  - Scripts: `lint` becomes `eslint . --max-warnings 0` (check only); `lint:fix` becomes `eslint . --fix`; `format` becomes `prettier --write .`; `format:check` becomes `prettier --check .`.
  - Dependencies: remove `eslint@8`, `@vue/eslint-config-typescript`, `@vue/eslint-config-prettier`, `@rushstack/eslint-patch`. Add `eslint@9`, `@eslint/js`, `typescript-eslint`. Keep `eslint-plugin-vue` and `eslint-config-prettier`. Pin versions after checking with `npm view`.
  - If the existing code has findings, do not reformat or fix them in this PR. Record counts in `docs/lint-baseline.md` and open a follow-up task.
- **T0.7** Measure lint and format cost. Time `npm run lint` and `npm run format:check` on `main` after T0.6. On a throwaway local branch, time an Oxlint run over JS and TS files only, with `eslint-plugin-oxlint` disabling overlapping ESLint rules. _Accept:_ `docs/lint-benchmark.md` with wall times, error counts, and whether the Oxlint run found the same issues. No dependency change lands in this PR. _Status:_ done — `docs/lint-benchmark.md` (lint 11.465 s, format 31.190 s, Oxlint 0.123 s on 64 JS/TS files; parity differs).
- **T0.8** Dependency version audit. Run `npm outdated` and `npm view` for Vite, Vitest, TypeScript, `vue-tsc`, and `vite-plugin-pwa`. Read the changelog of each candidate major version. _Accept:_ `docs/versions.md` lists current, latest, the breaking changes that apply, and a recommended order. No package changes in this PR. _Status:_ done — `docs/versions.md`.
- **T0.9** Upgrade `vite-plugin-pwa` to 2.0.0. Depends on T0.8. First check the advisory range (2.0.0 to 2.1.7 per the file reviewed) and confirm 2.0.0 is not affected, or pin the fixed version. _Accept:_ `npm run build` passes; the service worker registers and the app loads offline in `npm run preview`; precache size recorded in `docs/versions.md`. _Status:_ done — `vite-plugin-pwa@2.0.0`; audit clear for plugin/workbox; build/preview PASS; precache 58 entries 46,524.21 KiB; browser-level offline reload not executed (no browser in sandbox).
- **T0.10** Upgrade Vite to its latest stable major. Depends on T0.8 and T0.9. _Accept:_ `npm run dev`, `npm run build`, `npm run preview`, and `npm run test:unit` all pass, with the migration steps recorded in `docs/versions.md`. _Status:_ done — Vite 8.4.4 + plugin-vue 6.1.2 + devtools 8.2.1 + TS 5.9.3; dev/build/preview/type-check/tests PASS.
- **T0.11** OCR assets. Exclude the Tesseract assets from the PWA precache, load them on demand, and remove the relaxed-SIMD variant (keep `simd-lstm` plus the basic fallback with feature detection). _Accept:_ the precache manifest contains no Tesseract files; OCR still works in a manual test on one Android and one iOS device; the change is recorded in `docs/versions.md`. _Status:_ implemented — precache 27 entries/1,222.01 KiB, 0 Tesseract precache URLs, build/type-check/tests PASS; Android/iOS manual OCR test pending.
- **T0.12** TypeScript 7 and `vue-tsc` feasibility. Research only. _Accept:_ `docs/ts7.md` states whether `vue-tsc` supports TypeScript 7 for this project, with the evidence and a recommendation. No package changes. _Status:_ done — `docs/ts7.md`; recommendation: stay on TS ~5.9.3, defer TS7 until stable Vue content mapper / vue-tsc support.
- **T0.13** Oxlint for JS and TS (conditional). Runs only if T0.7 shows the saving meets the threshold in §10. Keeps `eslint-plugin-vue` for `.vue` files. _Accept:_ lint finds the same issues as ESLint on JS and TS (no new misses, verified in `docs/lint-benchmark.md`), and wall time drops by at least the agreed threshold.
- **T0.6a** Clear the lint and format baseline recorded in `docs/lint-baseline.md` in a separate PR. _Accept:_ `npm run lint` and `npm run format:check` pass.

**P1 — Data foundation**

- **T1.1** Dexie migration to v4 with the fields from §5. Map legacy label-only locations to `source: 'legacy'`. _Accept:_ a test migrates a v3 fixture and checks every field.
- **T1.2** Make `items` optional. If only an amount is given, create one default item. _Accept:_ saving an amount alone succeeds, and totals equal the amount.
- **T1.3** Add a `rates` store and a pure function `toBase(amount, currency, date)`. Throw a typed error when the rate is missing. _Accept:_ unit tests cover a hit, a miss, and same-currency.
- **T1.4** Soft delete and `version`. _Accept:_ delete sets `deleted_at`, and list queries exclude tombstones.
- **T1.5** JSON export and import with `schema_version`. _Accept:_ export, import, export produces byte-identical output.
- **T1.6** Legacy category mapping as a reviewable CSV (old to new). Not auto-applied. _Accept:_ the CSV covers every legacy value.

**P2 — Places**

- **T2.1** Places store with CRUD. _Accept:_ tests cover create, rename, and soft delete.
- **T2.2** Cluster past coordinates within 50 m into candidate places. The user names them. _Accept:_ a 20-point fixture produces the expected clusters.
- **T2.3** Place picker: chips for frequent places, free-text fallback, optional pin. _Accept:_ the picker returns a `place_id` or a free-text label, never both.

**P3 — Batch logger**

- **T3.1** Entry row: amount (`inputmode="decimal"`), currency (last used), category chips, place picker, note behind a toggle. _Accept:_ a common entry takes 2 taps.
- **T3.2** "Log day" screen: date defaults to today, multiple rows, one save. _Accept:_ saving 5 rows writes 5 records.
- **T3.3** Live GPS only when `now − occurred_at < 5 min`. Request permission once. _Accept:_ outside the window, no coordinates are stored.
- **T3.4** Offline save with a pending counter. Never block on the network. _Accept:_ a save in airplane mode persists and shows as pending.

**P4 — View**

- **T4.1** Recent list grouped by day. _Accept:_ renders 1,000 entries without jank.
- **T4.2** Month filter, with totals in base currency via `toBase`. _Accept:_ totals match a hand-computed fixture.
- **T4.3** Hide the old dashboard and analytics behind a flag. _Accept:_ routes still exist, and turning the flag off hides them.

**P5 — Sync to Pi**

- **T5.1** Pi service with SQLite, an append-only event table, and a current-state view. _Accept:_ replaying events rebuilds the state.
- **T5.2** Endpoints `POST /events` and `GET /events?since=`. Auth via Tailscale and a token. _Accept:_ duplicate event IDs are ignored.
- **T5.3** Phone outbox: queue, retry with backoff, idempotent by event ID. _Accept:_ kill the network mid-push; no duplicates after reconnect.
- **T5.4** Conflict rule: phone wins, and the losing version goes to `conflicts`. _Accept:_ a two-device test produces one winner and one conflict row.
- **T5.5** Scenario test: offline day, reconnect, verify counts on both sides. _Accept:_ counts match.

**P6 — Backups**

- **T6.1** systemd timer for a nightly SQLite dump and JSON export to `/srv/backups`. _Accept:_ the timer survives a reboot.
- **T6.2** `rclone crypt` remote on top of Google Drive. The passphrase lives in the owner's password manager, not on the Pi. _Accept:_ the encrypted file appears in Drive, and no plaintext does.
- **T6.3** Monthly restore-test checklist. _Accept:_ the restored row count matches the source.

**P7 — Suggestions**

- **T7.1** Rules: merchant or place maps to the most frequent label. _Accept:_ on legacy data, the rule's precision is measured and recorded.
- **T7.2** Model handles residue only, benchmarked on 200 legacy items first. Output is strict JSON, and the label must be in `CATEGORIES`. _Accept:_ invalid output is rejected, and no label outside the list is saved.
- **T7.3** Suggestions shown as one-tap approve. Store `category_source`. _Accept:_ accept, reject, and change are each recorded.

**P8 — Insights (deferred)**

- Recurring detection, costly entries, reduction recommendations. Starts only after P5 has run for 4 weeks.

## 7. Tool decisions

**Rule.** A tool changes only if one of these holds:

- **Must:** the tool is end-of-life, insecure, or blocks the baseline. The change is scheduled and does not wait for benchmarks.
- **May:** a benchmark or an advisory shows a measured gain with acceptable risk. The evidence goes in `docs/` before the PR, and the owner says "go".

Every tool change is one task in §6 with its own acceptance criteria. Tool changes are never bundled with feature work.

| Tool                                                     | Current                   | Decision                              | Rationale                                                                                                                                                                                                                     | Task                                        |
| -------------------------------------------------------- | ------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| ESLint                                                   | 8.57, legacy config       | **Must migrate to 9**                 | v8 is end-of-life; legacy config blocks modern plugins                                                                                                                                                                        | T0.6                                        |
| Prettier                                                 | 3.x                       | **Keep**                              | Mature and stable; the only formatter whose Vue output is trusted. Revisit only if T0.7 shows format time is a real problem.                                                                                                  | T0.6                                        |
| `eslint-plugin-vue`                                      | 9.x                       | **Keep**                              | Covers `.vue` template rules. Alternatives can't yet.                                                                                                                                                                         | T0.6                                        |
| Oxlint (JS/TS)                                           | not installed             | **May adopt**                         | Faster on JS and TS. Vue support is limited to `<script>` blocks, so ESLint stays for `.vue`. Adopt only if T0.7 meets the threshold in §10.                                                                                  | T0.7, T0.13                                 |
| `oxlint-vue`                                             | 0.3.2                     | **Not adopted**                       | Of 253 `eslint-plugin-vue` rules, 59 are native, 69 implemented, 70 missing. Early-stage.                                                                                                                                     | Revisit when the missing count is near zero |
| Oxfmt                                                    | not installed             | **Not scheduled**                     | Prettier-compatible, but for `.vue` it falls back to bundled Prettier, so the gain is small                                                                                                                                   | —                                           |
| Biome                                                    | not installed             | **Rejected**                          | Vue support is experimental (v2.3+ requires `html.experimentalFullSupportEnabled`). Its docs advise disabling unused-variable rules for `.vue` files, which is the same kind of failure seen in DashboardView. Two-tool risk. | —                                           |
| `vue-tsc`                                                | per `package.json`        | **Keep; evaluate**                    | Only type-checker that covers `.vue` files                                                                                                                                                                                    | T0.12                                       |
| TypeScript 7 (Go)                                        | not installed             | **Evaluate, do not migrate**          | Type-aware typescript-eslint reportedly works on TS 7, but `vue-tsc` support is unconfirmed (one source)                                                                                                                      | T0.12                                       |
| Vite                                                     | 5.x                       | **May upgrade**                       | Upgrade after plugin compatibility is confirmed                                                                                                                                                                               | T0.8, T0.10                                 |
| Vitest                                                   | per `package.json`        | **Keep; review in T0.8**              | Matches the stack                                                                                                                                                                                                             | T0.8                                        |
| `vite-plugin-pwa`                                        | `^1.2.0`                  | **Must check, then upgrade to 2.0.0** | Advisory range must be checked first; 2.0.0 is ESM-only and MIT                                                                                                                                                               | T0.8, T0.9                                  |
| `zod`                                                    | 4.2.1                     | **Must patch**                        | Advisory below 4.6.6. Import path validates untrusted JSON, so the DoS matters.                                                                                                                                               | T0.14                                       |
| `vue`                                                    | 3.5.26                    | **Must patch**                        | Advisory up to 3.5.41 via `@vue/server-renderer`, which the client build doesn't use. Patch anyway.                                                                                                                           | T0.14                                       |
| `vue-i18n`                                               | 9.11.0                    | **Must upgrade to 11**                | Advisory covers all of 9.x. First patched release is 11.4.14. Major upgrade, separate PR.                                                                                                                                     | T0.14b                                      |
| `uuid`                                                   | 9.0.1                     | **Remove**                            | One call site. `crypto.randomUUID()` is built in, and the fix path for `uuid` is a breaking v14.                                                                                                                              | T0.14                                       |
| Build tooling (`tailwindcss`, `postcss`, `autoprefixer`) | in `dependencies`         | **Move to dev**                       | Build-only, but declared as runtime, which puts their advisories in the production audit                                                                                                                                      | T0.15                                       |
| Tesseract WASM                                           | 45 MB, incl. relaxed-SIMD | **Migrate assets**                    | Precache exclusion, on-demand load, drop relaxed-SIMD                                                                                                                                                                         | T0.11                                       |
| Firebase, VueFire                                        | installed, unused         | **Remove**                            | Vendor lock-in, no use in code                                                                                                                                                                                                | T0.2                                        |
| Dexie                                                    | 4.x                       | **Keep; upgrade to 4.4.7 (verified)** | IndexedDB wrapper; pinned in T1.1                                                                                                                                                                                             | T1.1                                        |
| size-limit                                               | not installed             | **Adopt in CI**                       | Bundle budget; 14.3.0 verified on npm                                                                                                                                                                                         | owner, CI                                   |
| gitleaks, knip                                           | not installed             | **Adopt**                             | Secret scan and dead-code report, both deterministic                                                                                                                                                                          | owner, CI and PR review                     |
| codeknit, repomix, gitingest                             | not installed             | **Not adopted**                       | Not needed at this repo size; `codeknit` may be used once for planning                                                                                                                                                        | —                                           |

## 8. Execution

See `PROTOCOL.md`. Each task follows its session-start and finish steps. Tool-change tasks also follow §7.

## 9. Blockers

- None. T0.1 merged (PR #2) and the baseline passes on `main`. Next scheduled task in P0 order: T0.2.

## 10. Open decisions

1. Feature 003: **closed** (T0.4). Remaining work is absorbed by P1 and P4.
2. Base currency XOF: confirm.
3. OK to delete the old dashboard in P8 rather than keep it behind the flag?
4. ESLint type-aware rules (`recommendedTypeChecked`): on in pre-commit, in CI, or off? (Assumed: off until T0.6 is merged and lint time is measured.)
5. Contents of `.husky/post-commit`: paste it so it can be checked against the new lint setup.
6. Oxlint adoption threshold for T0.13: proposed at least 30% lint wall-time reduction on this repo, with no new misses. Confirm or change.
7. Vite target version for T0.10: latest stable major, or the one T0.8 recommends?
8. T0.14b (`vue-i18n` 9 to 11, major upgrade): **approved.**
9. Run order in P0 (T0.14 and T0.15 before T0.6): **approved.**
10. Post-commit hook (`.husky/post-commit`) runs full Vitest coverage with 80% thresholds plus `jscpd`; current coverage is below threshold, so commits exit 1 after the commit is created. Decide whether to raise baseline coverage or make the hook non-blocking.
11. `.github/workflows/deploy` uses Node 20 while `PROTOCOL.md` pins Node 24.x locally. Align in an owner-controlled CI task.
12. T0.13 Oxlint parity: standalone Oxlint misses `@typescript-eslint/ban-ts-comment` and adds `unicorn(no-empty-file)` compared with ESLint. Decide whether to adopt the combined Oxlint + ESLint pipeline (with the extra rule configured off if desired) or keep ESLint-only for JS/TS.
