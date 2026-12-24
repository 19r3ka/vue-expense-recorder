# Path A decisions and evidence

## A0 — Baseline

- Date: 2026-12-24
- Branch: `docs/a0-baseline` (MAP §6 names `cleanup/a0-baseline`; PROTOCOL §5.1 and the repository contract allow only `feat/`, `fix/`, `docs/`, `chore/`, `refactor/`, `test/`. Process uses the allowed prefix; drift reported to the owner.)
- Starting commit: `ad6ca4c` (`main`, PR #17 merged)
- Working tree before work: clean (`git status --porcelain` printed nothing)
- Remote: `origin http://127.0.0.1:8787/19r3ka/vue-expense-recorder.git` (fetch and push)

### Baseline results

| Command                | Exit code | Result                                                                                                                                                                            |
| ---------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run type-check`   | 2         | 1 error: `src/components/map/LocationPickerModal.vue(278,54): error TS2339: Property 'value' does not exist on type 'GeolocationCoordinates'.`                                    |
| `npx vitest run`       | 0         | 27 files passed, 144 tests passed                                                                                                                                                 |
| `npm run build`        | 1         | Failed in `type-check` with the same `LocationPickerModal.vue(278,54)` TS2339 error                                                                                               |
| `npm run lint`         | 1         | 7 problems: 1 error (`tests/unit/utils/stringUtils.spec.ts` `@ts-ignore`), 6 warnings (`ExpenseFormNew.vue`, `SetupModal.vue` x2, `useGeolocationMap.ts`, `DashboardView.vue` x2) |
| `npm run format:check` | 2         | Warnings for `.prettierrc.json` and `.vscode/extensions.json`; parse error in `index.html` (`Unexpected closing tag "html"`)                                                      |

Gate B status at A0: FAIL on `npm run type-check` and `npm run build`. Recorded only; not fixed in A0.

### A0.2

- `npm ci --ignore-scripts` exited 0 after using `npm_config_cache=/tmp/npm-cache`.
- `npx husky` exited 0; `node_modules/` exists; `git config core.hooksPath` is `.husky/_`.

### A0.4

- `npx --yes knip --reporter compact` version: `6.58.0`
- Exit code: 1 (unused files/findings reported in `docs/knip-a.txt`).
- knip was not added as a dependency (D9 default: `npx`, no devDependency).

## Decisions applied (MAP §10 unanswered; defaults used)

- D1: XOF (default)
- D2: keep `useErrorHandling.ts` (default)
- D3: defer Tesseract precache exclusion (default)
- D4: none; A6.2–A6.4 blocked (default)
- D5: approve moving `vitest` and `jscpd` to `pre-push` (default)
- D6: approve `npx vitest run` on pre-push without coverage threshold; threshold stays in config (default)
- D7: ESLint type-aware rules off (default)
- D8: merge commit for phase PRs (default)
- D9: `npx` at recorded version, no devDependency (default)

## A0 baseline fix (owner-approved)

- Branch: `fix/a0-baseline`, PR #19, stacked on `docs/a0-baseline`.
- `src/components/map/LocationPickerModal.vue`: template changed from `coords.value` to `coords` (Vue auto-unwraps the ref).
- Evidence: `npm run type-check` exit 0; `npx eslint src/components/map/LocationPickerModal.vue --max-warnings 0` exit 0.

## A1 — Dead code

- `src/components/ExpensesList.vue`: KEEP (B3).
- `src/components/dashboard/BudgetSummaryCard.vue`: KEEP (B4).
- `src/composables/useGeolocationMap.ts`: KEEP (B6).

### A1.6 `useErrorHandling.ts`

- D2 = keep. File kept.
- Two TODOs recorded:
  - line 9: `TODO: add more error types as needed`
  - line 15: `TODO: update the properties according to ErrorRecord changes`

## Owner decisions recorded (2026-12-24)

- D1: XOF
- D2: keep
- D3: defer
- D4: `{{IP}}` (owner reply contained this placeholder, not a concrete bind address; A6.2–A6.4 remain blocked pending the actual IP)
- D5: approve
- D6: approve
- D7: off
- D8: merge commits
- D9: npx, no devDependency

A1.6 done: decision line and both TODOs recorded above.

## A3 — Data characterization

### A3.1 Authoritative category list

- Evidence: `grep -rn "'Food'" src` matches `src/data/categories.ts:4` (the `CATEGORIES` list) and `src/db/seed.ts:49`, `src/db/seed.ts:56` (sample seed expense values, not a category list).
- `src/schemas/expense.schema.ts` imports `CATEGORIES` from `@/data/categories` and defines `CategorySchema = z.enum(CATEGORIES)`.
- Conclusion: one authoritative category list. The literal `'Food'` uses in `src/db/seed.ts` are data values; no second list exists and no schema rewrite was made.
- MAP wording drift reported: MAP A3.1 says the grep matches only `src/data/categories.ts`; it also matches `src/db/seed.ts`.

### A3.3 Analytics `'Other'`

- `src/stores/analytics.ts:71` `'Other'` is the chart bucket label for spend outside the top 5 categories; `src/stores/analytics.ts:87` maps the `'All'` filter into that bucket. Both are chart-domain labels, not category enum values. Kept.

### A3.7 Dexie v3 structure snapshot

- Database name: `ExpenseDatabase`.
- Declared versions (no `.upgrade(...)` callbacks exist):
  - `this.version(1).stores({ expenses: '&id, date, category, updatedAt' })`
  - `this.version(2).stores({ budgets: '&id, categoryId, period' })`
  - `this.version(3).stores({ receipts: '&id', drafts: '&id, createdAt' })`
- Stores and indexes:
  - `expenses`: primary key `&id`; indexes `date`, `category`, `updatedAt`
  - `budgets`: primary key `&id`; indexes `categoryId`, `period`
  - `receipts`: primary key `&id`; no secondary indexes
  - `drafts`: primary key `&id`; index `createdAt`
- `grep -n "version(" src/db/dexie.ts` output: lines 14 (`version(1)`), 18 (`version(2)`), 22 (`version(3)`). No Dexie version change in Path A.

## A4 — OCR and PWA precache

### A4.1 `useOCR.ts` worker configuration (initial characterization before A4.5 fix)

- `src/composables/useOCR.ts:18`: `worker = await createWorker('eng')` — only the language is passed; there is no options object.
- No `corePath`, `langPath`, or `workerPath` is set anywhere in `useOCR.ts`.
- Worker location: browser default from `tesseract.js` (`https://cdn.jsdelivr.net/npm/tesseract.js@v7.0.0/dist/worker.min.js`), because no `workerPath` override is supplied.
- `corePath`: absent; `tesseract.js` defaults to the jsDelivr CDN for `tesseract.js-core` (see `node_modules/tesseract.js/src/worker/browser/getCore.js`).
- `langPath`: absent; `tesseract.js` defaults to the jsDelivr CDN for `@tesseract.js-data/eng` (see `node_modules/tesseract.js/src/worker-script/index.js`).
- Therefore `useOCR.ts` does not load its runtime assets from `public/tesseract`; it relies on the tesseract.js CDN defaults. The `public/tesseract` files are only listed in the PWA precache manifest configured by `vite.config.ts`.

### A4.2 `VitePWA` workbox precache configuration

- `vite.config.ts:105` `globPatterns`: `['**/*.{js,css,html,ico,png,svg,wasm,gz,woff2}']`. This pattern matches `public/tesseract` assets (`.js`, `.wasm`, `.gz`) and `public/` assets such as `favicon.ico`, in addition to built app assets.
- `vite.config.ts:109-130` `additionalManifestEntries` (20 entries, all under `tesseract/` in `public/tesseract`):
  - `tesseract/eng.traineddata.gz`
  - `tesseract/tesseract-core-lstm.js`
  - `tesseract/tesseract-core-lstm.wasm`
  - `tesseract/tesseract-core-lstm.wasm.js`
  - `tesseract/tesseract-core-relaxedsimd-lstm.js`
  - `tesseract/tesseract-core-relaxedsimd-lstm.wasm`
  - `tesseract/tesseract-core-relaxedsimd-lstm.wasm.js`
  - `tesseract/tesseract-core-relaxedsimd.js`
  - `tesseract/tesseract-core-relaxedsimd.wasm`
  - `tesseract/tesseract-core-relaxedsimd.wasm.js`
  - `tesseract/tesseract-core-simd-lstm.js`
  - `tesseract/tesseract-core-simd-lstm.wasm`
  - `tesseract/tesseract-core-simd-lstm.wasm.js`
  - `tesseract/tesseract-core-simd.js`
  - `tesseract/tesseract-core-simd.wasm`
  - `tesseract/tesseract-core-simd.wasm.js`
  - `tesseract/tesseract-core.js`
  - `tesseract/tesseract-core.wasm`
  - `tesseract/tesseract-core.wasm.js`
  - `tesseract/worker.min.js`
- The overlap between `globPatterns` and `additionalManifestEntries` produces duplicate precache entries for those tesseract files.

### A4.3 Precache measurement (2026-12-24)

- `npm run build` output: PWA v2.0.0, `precache 58 entries (46524.19 KiB)`.
- From `dist/sw.js` precache manifest: 58 entries covering 37 unique URLs (21 duplicate URLs); unique file size sum: 47,641,104 bytes = 46,524.52 KiB = 45.43 MiB.
- Tesseract share: 40 of 58 manifest entries (20 unique URLs), 46,377,722 bytes = 45,290.74 KiB = 44.23 MiB, about 97.35% of unique precache bytes.
- Non-Tesseract unique precache assets: 17 URLs, 1,263,382 bytes.

### A4.4 Tesseract precache exclusion

- Skipped per D3 = defer (owner decision 2026-12-24). No `globIgnores` or `vite.config.ts` change made.

### A4.5 device check and offline asset fix (2026-12-24)

- Owner device result (FAIL before fix): app loaded, airplane mode enabled, Add new expense → camera icon → receipt selected from gallery. Receipt preview appeared, but OCR did not populate the form.
- Cause: `useOCR.ts` called `createWorker('eng')` with no paths, so tesseract.js tried to load worker, core, and language assets from the jsDelivr CDN after the device was offline.
- Fix: `useOCR.ts` now derives local asset URLs from `import.meta.env.BASE_URL` + `tesseract/` and passes `workerPath`, `corePath`, and `langPath` to `createWorker`. Those files are already precached from `public/tesseract`.
- Evidence: `src/composables/useOCR.ts` uses local URLs; production build embeds `/vue-expense-recorder/tesseract/`; `tests/unit/composables/useOCR.spec.ts` asserts the local paths and passes (6 tests); `npm run build` exits 0; full `npx vitest run` exits 0.
- Device retest: pending owner retest after rebuild/preview.

## A6 — Hooks and dev-server exposure

### A6.1 Hook move

- `.husky/post-commit` now contains only `# Checks run in pre-push.` (no vitest or jscpd).
- `.husky/pre-push` runs `npx vitest run` (no coverage threshold; D6) and `npx jscpd` (D5).
- Evidence: `grep -n "vitest\|jscpd" .husky/post-commit` prints nothing; `sh .husky/pre-push` result recorded in the PR; a commit runs no test/jscpd step.

### A6.2–A6.4 D4 resolution

- Earlier owner reply contained the literal placeholder `{{IP}}`; A6.2–A6.4 were blocked.
- Owner answered on 2026-12-24: D4 = `localhost`. Recorded in MAP §10.

## A7 — Closure

### A7.1 Five-command gate (2026-12-24)

Command: `npm run type-check && npx vitest run && npm run build && npm run lint && npm run format:check`

- Exit code: 0 (all five passed)
- `npm run type-check`: exit 0
- `npx vitest run`: exit 0 — 27 files, 144 tests passed
- `npm run build`: exit 0 — PWA v2.0.0, 58 precache entries (46,524.19 KiB)
- `npm run lint`: exit 0 — 0 problems
- `npm run format:check`: exit 0 — all matched files formatted

### A7.2 A0.3 vs A7.1 comparison

| Command                | A0.3 baseline                      | A7.1 closure                 | Status               |
| ---------------------- | ---------------------------------- | ---------------------------- | -------------------- |
| `npm run type-check`   | exit 2 (1 TS error)                | exit 0                       | fixed, no regression |
| `npx vitest run`       | exit 0 (27 files, 144 tests)       | exit 0 (27 files, 144 tests) | no regression        |
| `npm run build`        | exit 1 (TS error in type-check)    | exit 0                       | fixed, no regression |
| `npm run lint`         | exit 1 (7 problems)                | exit 0                       | fixed, no regression |
| `npm run format:check` | exit 2 (2 warnings, 1 parse error) | exit 0                       | fixed, no regression |

No command regressed; no exceptions needed.
