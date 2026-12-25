# MAP.md — vue-expense-recorder

**Status:** v4. Path A is closed (stack PRs #18–#25; A7 closure is verified by B0.1). Path B is the only scheduled work. Paths C and P8 are not scheduled. The owner merges. Execution rules are in `PROTOCOL.md` v4.

## 1. Goal

A phone-first expense logger that works offline, records place and currency, syncs to a Pi over Tailscale, and backs up encrypted to Google Drive. Path B delivers the offline-first local product. Sync and backup are Path C.

## 2. Locked decisions

1. The phone (PWA + IndexedDB) is the primary store and the only entry point. The laptop view is out of v1.
2. Entry is end-of-day batch logging. Each row: amount, currency (last used), category, place, optional note.
3. GPS is captured only if the entry is made within 5 minutes of the purchase. Otherwise no coordinates are stored.
4. Places are shared named records. Entries reference a place or carry a free-text label, never both.
5. Store `amount_original` (integer minor units) and `currency`. Convert at compute time through the rate table.
6. Categories: one fixed list in `src/data/categories.ts`. Suggestions return only labels from that list. The user approves each one.
7. Sync (Path C): append-only events. The phone pushes; the Pi is the replica. Conflicts: phone wins; the losing version goes to a conflicts table.
8. Backups (Path C): nightly Pi dump, `rclone crypt` to Google Drive.
9. Firebase and VueFire are removed. No hosted backend.
10. Lint and format: ESLint 9 flat config and Prettier. Biome is rejected.
11. One plan (this file), one accountable owner who merges. Agents execute scheduled tasks and do not coordinate with each other.
12. **Schema changes happen only in B2** (Dexie v4), after the B1 pure contract is merged. No other phase touches the Dexie version.
13. **Default for anything ambiguous is no change.** Unanswered questions use the value in §10.
14. **Money is integer minor units in storage.** Floats are parsed from user input once, at the input boundary, and converted with `toMinor`. Stored and aggregated values are integers.
15. **Rate convention:** `rate_micro` is the number of XOF minor units for one major unit of the foreign currency, times 10^6, as an integer.
16. **Deletion is a tombstone** (`deleted_at`). Every read path filters tombstones; B8.3 guards this.
17. **Categorization is deterministic and history-based.** No model-based suggestions. A tie returns no suggestion.
18. **A missing rate throws `MissingRateError`.** No nearest-date or today's-rate fallback.
19. **Export and import are atomic across expenses, places and rates.**
20. **Owner touchpoints are fixed** to the list in §9.

## 3. Assumptions

- Base currency is XOF.
- The Pi stores data in SQLite (Path C).
- Spec-kit folders `specs/001`–`010` stay as history.
- Settings (`localStorage`) keep their current persistence in Path B. Moving them to Dexie is Path C.
- Budgets are measured in base currency.
- Migrated legacy rows get `category_source: 'legacy'`.
- The old dashboard is kept, behind a visibility flag, not removed.

## 4. Current state

- **Path A:** stack PRs #18 (A0), #19 (baseline fix), #20 (A1), #21 (A2), #22 (A3), #23 (A4, HUMAN OCR check pending), #24 (A5), #25 (A6). A7 closure is pending at the time of writing. B0.1 verifies that A7 is merged.
- **Dexie:** v1–v3 in code. No v4 yet.
- **Money:** `amount` is a float. No places or rates store exists.
- **OCR:** `useOCR.ts` calls `createWorker('eng')` with no path options, so tesseract.js uses its CDN defaults. This is fixed in F1 before batch logging (B5) relies on OCR.
- **Baseline at A0:** type-check exit 2 (one template error, fixed in #19); vitest 27 files / 144 tests pass; lint 7 problems; format:check exit 2. A2 and A7 record the current values.

## 5. Data model (v4, canonical)

```ts
type Expense = {
  id: string // UUID, generated on device
  version: number // starts at 1; +1 on each edit
  created_at: string // ISO 8601
  updated_at: string // ISO 8601
  deleted_at: string | null // tombstone
  occurred_on: string // YYYY-MM-DD, local calendar date
  amount_original: number // integer, minor units of `currency`
  currency: string // ISO 4217
  category: Category // from CATEGORIES
  category_source: 'manual' | 'rule' | 'ocr' | 'legacy'
  place_id: string | null
  place_label_override: string | null // used only when place_id is null
  location: { lat: number; lng: number } | null // set only inside the GPS window
  note: string | null
  items?: LineItem[] // optional; never fabricated during parsing
}

type Place = {
  id: string
  name: string
  lat: number | null
  lng: number | null
  radius_m: number // 50 for clustered places
  updated_at: string
  deleted_at: string | null
}

type Rate = {
  currency: string // ISO 4217, not the base currency
  date: string // YYYY-MM-DD
  rate_micro: number // integer; XOF minor units per 1 major unit × 10^6
  updated_at: string
}
```

Removed from v3 design: `source` on rates (manual only in Path B), `version` on places, and model-based category sources.

## 6. Tasks

Only phases in this section may be started, in the order shown. Each phase is one branch and one PR. Each task is one commit, with its ID at the start of the message.

**Gate types**

- **AUTO:** the agent runs the phase to completion.
- **HM (human at merge):** the agent writes `docs/device-checks/<ID>.md` with exact steps and expected values. The PR is opened marked `HM: <ID>`. The agent continues to the next phase without waiting. The owner runs the check and records the result in the PR before merging.

### Path A — closed

Phase status is recorded in the PR stack. The detailed Path A checklist is in the v3 history of this file.

| Phase        | PR      | Status                     |
| ------------ | ------- | -------------------------- |
| A0 baseline  | #18     | merged or in stack         |
| baseline fix | #19     | in stack                   |
| A1–A6        | #20–#25 | in stack; A4 HM pending    |
| A7 closure   | —       | pending (verified by B0.1) |

### PR-00 — Plan v4 (owner merges first)

Branch `docs/b00-plan-v4`. Replaces this file and `PROTOCOL.md`.

- [x] **PR-00** Both files merged to `main` (done, PR #27).
  - _Done when:_ `grep -n "Status:\*\* v4" MAP.md` matches, and `grep -n "Protocol.*v4" PROTOCOL.md` matches.

### B0 — Verify and record (`docs/b0-verify`, AUTO)

- [x] **B0.1** Confirm Path A closure. Run `git log main --oneline | head -20` and check that A7 is merged (done, PR #28).
  - _Done when:_ the closure commit is on `main`. If it is not, **STOP** (PROTOCOL §5.5).
- [x] **B0.2** Create `docs/decisions-b.md` with BD1–BD12 from §10, marked locked (done, PR #28).
  - _Done when:_ the file has 12 rows, each with a value.
- [x] **B0.3** Record the Gate B baseline in `docs/decisions-b.md`: `npm run type-check`, `npx vitest run`, `npm run build`, with exit codes (done, PR #28).
  - _Done when:_ all three exit 0. If any fails, **STOP**.

### F1 — OCR local assets (`fix/ocr-local-assets`, AUTO, checked in H2)

- [x] **F1.1** Read `src/composables/useOCR.ts`. Record the current `createWorker` call and its line numbers in `docs/decisions-b.md` (done, PR #29).
  - _Done when:_ recorded.
- [x] **F1.2** List `public/tesseract/` with `ls`. Configure `createWorker` with explicit same-origin `workerPath`, `corePath`, and `langPath` that point at the files found there. Use the exact file names on disk (done, PR #29).
  - _Done when:_ `grep -n "workerPath\|corePath\|langPath" src/composables/useOCR.ts` shows all three; `npm run build` exits 0. If a required file is missing from `public/tesseract/`, **STOP** and report the missing name.
- [x] **F1.3** Add `tests/unit/composables/useOCR.spec.ts`. Mock `tesseract.js` and assert that the three paths are local and same-origin (done, PR #29).
  - _Done when:_ `npx vitest run tests/unit/composables/useOCR.spec.ts` exits 0.
- [x] **F1.4** After `npm run build`, confirm the Tesseract files are in `dist/` (done, PR #29).
  - _Done when:_ `ls dist/tesseract` lists the same file names as `public/tesseract`.

_Phase VERIFY:_ type-check, `npx vitest run`, build. Human check: **H2** (B5.10).

### B1 — Pure data foundation (`feat/b1-pure-data`, AUTO)

No runtime module imports the new files except tests.

- [x] **B1.1** Create `src/data/currencyExponents.ts` with an ISO 4217 exponent for every currency in `src/data/currencies.ts` (XOF 0, EUR 2, USD 2, and the rest). Export `exponentOf(code)`, which throws on unknown codes (done, PR #30).
  - _Done when:_ a unit test passes for every code in `currencies.ts`, and rejects `"ZZZ"`.
- [x] **B1.2** Create `src/utils/money.ts` with `toMinor(amount, currency)` and `fromMinor(minor, currency)`. Reject non-finite input, unknown currency, and non-integer minor values. Use `Math.round(amount × 10^exp)` (done, PR #30).
  - _Done when:_ `npx vitest run tests/unit/utils/money.spec.ts` exits 0 and covers 1234.50 EUR → 123450, 1500 XOF → 1500, round trips, and each rejection.
- [x] **B1.3** Create `src/schemas/expense.v4.schema.ts` matching §5. Do not import it anywhere in runtime code (done, PR #30).
  - _Done when:_ a schema test accepts a valid record and rejects a float `amount_original`, a 2-letter currency, a non-date `occurred_on`, and an unknown category.
- [x] **B1.4** Create `src/schemas/receipt.schema.ts`. `items` is optional, and parsing never creates items (done, PR #30).
  - _Done when:_ tests cover with items, without items, and an invalid item.
- [x] **B1.5** Create `src/db/migrations/v3ToV4.ts` with pure `migrateExpenseV3(record)`. Apply: missing currency → XOF (BD5); label-only location → `place_id: null` and the label in `place_label_override` (BD3); date with time → date part only (BD4); `category_source: 'legacy'` (done, PR #30).
  - _Done when:_ every record in `tests/fixtures/legacy-expenses.json` maps to output that passes the B1.3 schema.
- [x] **B1.6** Add `tests/unit/db/v3ToV4.spec.ts`, asserting each field for: valid, legacy with items, legacy without items, missing currency, label-only location, and timestamped date (done, PR #30).
  - _Done when:_ `npx vitest run tests/unit/db/v3ToV4.spec.ts` exits 0, and `git diff -- tests/fixtures` is empty.
- [x] **B1.7** Create `docs/category-map-legacy.csv` with the columns `legacy_value,count,proposed_category,approved`. Leave `approved` blank. Do not apply the mapping (done, PR #30).
  - _Done when:_ every distinct legacy category in the fixture has a row, and `grep -rn "category-map-legacy" src` prints nothing.

_Phase VERIFY:_ type-check, `npx vitest run`, build.

### B2 — Runtime schema v4 and backup (`feat/b2-runtime-schema-backup`, AUTO, HM H1)

The only phase that changes the Dexie version.

- [x] **B2.1** In `src/db/dexie.ts`, keep v1–v3 unchanged. Add `version(4)` with `expenses` (indexes `occurred_on`, `deleted_at`, `category`), `places`, and `rates`. Its upgrade calls `migrateExpenseV3` (done, PR #31).
  - _Done when:_ `grep -n "version(" src/db/dexie.ts` lists 1–4; `git diff` shows no change inside the v1–v3 blocks; type-check exits 0.
- [x] **B2.2** Add `toView(expenseV4)` to `src/stores/expenses.ts`, using `fromMinor` (done, PR #31).
  - _Done when:_ tests cover XOF, EUR and USD; `git diff --stat` shows no `.vue` file changed.
- [x] **B2.3** `createExpense` writes a v4 record: UUID, `amount_original` via `toMinor`, currency, `version: 1`, `created_at`, `updated_at`, `occurred_on`. If there are no items, create one default item (T1.2) (done, PR #31).
  - _Done when:_ a store test asserts the persisted shape.
- [x] **B2.4** Editing increments `version` and sets `updated_at`, and leaves other fields unchanged (done, PR #31).
  - _Done when:_ a test shows version 1 → 2.
- [x] **B2.5** `deleteExpense` sets `deleted_at`. Ordinary selectors filter tombstones. The raw table keeps the row (done, PR #31).
  - _Done when:_ a test confirms the row is excluded from selectors and still in Dexie; `grep -rn "db.expenses" src` shows every call either filtering `deleted_at` or justified in the PR.
- [x] **B2.6** OCR draft confirmation in `src/stores/drafts.ts` converts to minor units and does not create a duplicate default item (done, PR #31).
  - _Done when:_ a test shows a 12.50 EUR draft stored as 1250.
- [x] **B2.7** `src/db/seed.ts` writes v4 records (done, PR #31).
  - _Done when:_ every seeded record passes the B1.3 schema.
- [x] **B2.8** Create `src/utils/exportImport.ts` with `exportAll(now?)`. Output: `{ schema_version: 4, exported_at, expenses, places, rates }`, including tombstones. `now` is injectable (done, PR #31).
  - _Done when:_ two exports of the same data with the same injected time are byte-identical.
- [x] **B2.9** Add `importAll(json)`. Reject `schema_version > 4`. Validate every row. Write expenses, places and rates in one transaction. Skip identical IDs. Report conflicting IDs without overwriting. Any invalid row rejects the whole import (done, PR #31).
  - _Done when:_ tests cover valid import, duplicates, conflicts, future version, malformed row, injected failure with no partial writes, and export → import → export byte-identical.
- [x] **B2.10** Add Export and Import controls to `src/views/SettingsView.vue`, with success and failure messages (done, PR #31).
  - _Done when:_ component tests cover both paths; `npm run build` exits 0.
- [x] **B2.11** Money invariant test: every persisted monetary field across the v4 writers is an integer (done, PR #31).
  - _Done when:_ `npx vitest run tests/unit/db/money-invariant.spec.ts` exits 0.
- [x] **B2.12** HM: write `docs/device-checks/H1.md` (see §9, item 3) (done, PR #31).
  - _Done when:_ the file is committed.

_Phase VERIFY:_ type-check, `npx vitest run`, build. Human check: **H1**.

### B3 — Places (`feat/b3-places`, AUTO)

- [x] **B3.1** Create `src/stores/places.ts` with `createPlace`, `renamePlace`, `deletePlace` (soft), `listPlaces` (excludes tombstones) (done, PR #32).
  - _Done when:_ tests cover create, rename, delete, and exclusion.
- [x] **B3.2** Create `src/utils/clusterPlaces.ts` with pure `clusterPoints(points, 50)` using Haversine distance. Add `tests/fixtures/places-20.json` (done, PR #32).
  - _Done when:_ the 20-point fixture gives the expected clusters and centers, and boundary tests at 49.9 m and 50.1 m pass.
- [x] **B3.3** Create `src/utils/gpsWindow.ts` with `shouldCaptureGps(occurredAtIso, nowIso)`. True only when 0 ≤ now − occurred < 5 min (done, PR #32).
  - _Done when:_ tests show 4:59 → true, 5:00 → false, future → false, invalid date → false.
- [x] **B3.4** Create `src/utils/resolvePlaceSelection.ts`. Returns exactly one of `{ place_id }` or `{ place_label_override }`. Empty input throws (done, PR #32).
  - _Done when:_ tests cover chip selection, free text, empty, and an invalid selection.
- [x] **B3.5** Create `src/components/map/PlacePicker.vue` with frequent-place chips, free text, and an optional pin. It emits only the B3.4 result (done, PR #32).
  - _Done when:_ component tests cover chip, text, and empty input.
- [x] **B3.6** Integrate `PlacePicker` into `src/components/map/LocationPickerModal.vue` and `src/components/ExpenseFormNew.vue`. Cancelling triggers no GPS capture (done, PR #32).
  - _Done when:_ component tests pass, including the cancel case; existing tests pass unchanged.

_Phase VERIFY:_ type-check, `npx vitest run`, build.

### B4 — FX and analytics (`feat/b4-fx-analytics`, AUTO)

- [x] **B4.1** Create `src/stores/rates.ts`: upsert by (currency, date), exact-date lookup, and status `ok` or `missing` (done, PR #33).
  - _Done when:_ tests cover create, edit, exact lookup, and missing.
- [x] **B4.2** Create `src/utils/fx.ts` with `toBase(amountMinor, currency, date, rates)`. Same currency returns the input unchanged. Otherwise: `baseMinor = roundHalfAwayFromZero(amountMinor × rate_micro / (10^exp × 10^6))`, computed with BigInt. No fallback. Missing rate throws `MissingRateError` (done, PR #33).
  - _Done when:_ tests cover same currency, a hit, a miss, half-unit rounding both ways, and no fallback to a nearby date.
- [x] **B4.3** Create `src/utils/groupByDay.ts`. Stable order. Does not mutate its input (done, PR #33).
  - _Done when:_ a 1,000-record fixture gives the expected groups and the input is unchanged.
- [x] **B4.4** Create `src/utils/monthTotals.ts`, using `toBase` and excluding tombstones (done, PR #33).
  - _Done when:_ hand-computed fixtures for XOF, EUR and USD match, and a missing rate throws.
- [x] **B4.5** Update `src/utils/math/analytics.ts`, `src/utils/math/scroogeAggregator.ts`, and `src/stores/analytics.ts` so all money uses minor units and `toBase` (done, PR #33).
  - _Done when:_ tests cover multi-currency totals, category aggregation, tombstone exclusion, and missing-rate propagation.
- [x] **B4.6** Create `src/views/RecentView.vue`: grouped by day, month filter, base-currency totals, and empty state (done, PR #33).
  - _Done when:_ component tests cover normal, empty, and filtered states.
- [x] **B4.7** On `MissingRateError`, show an "Add rate" prompt that opens rate entry (done, PR #33).
  - _Done when:_ a component test shows the prompt and the entry flow.
- [x] **B4.8** Register the RecentView route in `src/router/index.ts` (done, PR #33).
  - _Done when:_ a router test resolves the route.

_Phase VERIFY:_ type-check, `npx vitest run`, build.

### B5 — Batch logging (`feat/b5-batch-logging`, AUTO, HM H2)

- [x] **B5.1** Add batch helpers to `src/stores/drafts.ts`: multiple unsaved rows, local-date normalization, OCR prefill, and persistence across reload (done, PR #34).
  - _Done when:_ tests cover persistence, day boundaries under a fixed `TZ`, and OCR prefill without losing rows.
- [x] **B5.2** Create `src/components/batch/EntryRow.vue`: amount (`inputmode="decimal"`), currency, category chips, PlacePicker, note. Parse the amount string and call `toMinor` here, once (done, PR #34).
  - _Done when:_ component tests cover input, validation, and emitted v4-compatible data.
- [x] **B5.3** Add Add & Next to `src/components/ExpenseFormNew.vue`. Unsaved rows stay intact between additions (done, PR #34).
  - _Done when:_ a test adds three rows in one session and keeps all three.
- [x] **B5.4** Create `src/views/LogDayView.vue`: date defaults to today, multiple rows, one Save. Register the route (done, PR #34).
  - _Done when:_ router and component tests pass.
- [x] **B5.5** Add `saveBatch(rows, date)` in one Dexie transaction (done, PR #34).
  - _Done when:_ five rows save; an injected failure leaves zero rows.
- [x] **B5.6** In `saveBatch`, call `shouldCaptureGps` per row and store `location` only when it returns true (done, PR #34).
  - _Done when:_ a test confirms only eligible rows carry coordinates.
- [x] **B5.7** Pending counter (BD9): number of expenses created since the last successful export. Export success resets it. Export failure does not (done, PR #34).
  - _Done when:_ tests cover increment, reset, and failure preservation.
- [x] **B5.8** Add a Log Day link to navigation (done, PR #34).
  - _Done when:_ build exits 0.
- [x] **B5.9** Editing in `src/components/ExpensesList.vue` and `src/components/ledger/ExpenseEditDrawer.vue` persists v4 fields. Delete creates a tombstone (done, PR #34).
  - _Done when:_ store and component tests pass.
- [x] **B5.10** HM: write `docs/device-checks/H2.md` (see §9, item 3). It covers batch saving offline, reopening the app, the pending counter, OCR offline through F1, and the tap count (done, PR #34).
  - _Done when:_ the file is committed.

_Phase VERIFY:_ type-check, `npx vitest run`, build. Human check: **H2**.

### B6 — Budgets (`feat/b6-budgets`, AUTO)

- [x] **B6.1** Characterize `src/stores/budgets.ts` and `src/components/dashboard/BudgetSummaryCard.vue`. Record current behavior in `docs/decisions-b.md` (done, PR #35).
  - _Done when:_ the notes are recorded.
- [x] **B6.2** Create `src/utils/budgetStatus.ts` with `budgetStatus(budgetMinor, spentMinor)`: `ok` below 80%, `warn` from 80% to below 100%, `over` at 100% or more. A zero or negative budget returns `invalid` (done, PR #35).
  - _Done when:_ tests cover 79%, 80%, 100%, 120%, zero, and negative.
- [x] **B6.3** `src/stores/budgets.ts` takes spent amounts from `monthTotals` in XOF, excluding tombstones (done, PR #35).
  - _Done when:_ tests cover under, warn, over, a deleted expense, and a foreign-currency expense.
- [x] **B6.4** `BudgetSummaryCard.vue` uses `budgetStatus` (done, PR #35).
  - _Done when:_ component tests cover all statuses and an empty budget.
- [x] **B6.5** `src/views/BudgetView.vue` shows threshold status and progress (done, PR #35).
  - _Done when:_ component tests pass.
- [x] **B6.6** Add the alert keys to the English and French locale files (done, PR #35).
  - _Done when:_ a test confirms both locales have the same key set.

_Phase VERIFY:_ type-check, `npx vitest run`, build.

### B7 — Deterministic suggestions (`feat/b7-suggestions`, AUTO)

- [x] **B7.1** Create `src/utils/suggestCategory.ts` with `suggestCategory(key, history)`. Returns the most frequent valid category for the key, or `null` when there is no match or the top two are tied (done, PR #36).
  - _Done when:_ tests cover match, no match, tie, and an invalid historical category.
- [x] **B7.2** Update `src/composables/useAutoCategorization.ts` to build the history lookup, constrained to `CATEGORIES` (done, PR #36).
  - _Done when:_ tests cover ranking and invalid-label rejection.
- [x] **B7.3** Add `tests/eval/suggestions.spec.ts`. It evaluates on the legacy fixture only, with no network, and writes `docs/suggestions.md` with precision, sample size, and method (done, PR #36).
  - _Done when:_ the file contains the figures from the run. The figure is not presented as a forecast.
- [x] **B7.4** Set `category_source`: accepting a suggestion → `rule`; accepting an OCR category → `ocr`; any manual change → `manual` (done, PR #36).
  - _Done when:_ tests cover manual entry, accept, reject, and a later manual change.
- [x] **B7.5** Update `src/utils/ocrHeuristics.ts`: reject labels outside `CATEGORIES`, and never overwrite a user-selected category (done, PR #36).
  - _Done when:_ tests cover both.
- [x] **B7.6** Add a one-tap suggestion chip to `EntryRow.vue` and the expense edit UI. Applied only on tap (done, PR #36).
  - _Done when:_ component tests cover accept, reject, and change.

_Phase VERIFY:_ type-check, `npx vitest run`, build.

### B8 — Closure (`docs/b8-closure`, AUTO, HM H3)

- [x] **B8.1** Add `src/config/flags.ts` with `LEGACY_DASHBOARD` (default `true`). The flag controls visibility only. Routes stay registered (done, PR #37).
  - _Done when:_ router tests pass with the flag on and off.
- [x] **B8.2** Gate legacy analytics in `src/views/DashboardView.vue` on the flag (done, PR #37).
  - _Done when:_ tests cover both flag states.
- [x] **B8.3** Tombstone guard: insert live and deleted expenses and assert that expense lists, monthly totals, budgets, charts, category aggregations and recent views all exclude the deleted ones (done, PR #37).
  - _Done when:_ `npx vitest run tests/unit/tombstones.spec.ts` exits 0.
- [x] **B8.4** Confirm Path B scope: `find src -path "*sync*" -o -path "*outbox*"` prints nothing, and there is no Pi code (done, PR #37).
  - _Done when:_ the command prints nothing.
- [x] **B8.5** Run the five-command gate: `npm run type-check && npx vitest run && npm run build && npm run lint && npm run format:check` (done, PR #37).
  - _Done when:_ all five exit 0.
- [x] **B8.6** HM: write `docs/device-checks/H3.md` (see §9, item 3). It covers GPS inside and outside the window, manual place cancel, a monthly total against a hand calculation, scrolling a 1,000-entry list, and accept, reject and change on a suggestion (done, PR #37).
  - _Done when:_ the file is committed.
- [x] **B8.7** Update §6 with the PR numbers for every Path B phase. Set §9 to "None" (done, PR #37).
  - _Done when:_ every B task has a status and a PR.

**Path B is complete when `main` passes B8.5 and H1, H2 and H3 are recorded as passed.**

### Deferred — not scheduled

| Item                                                                         | Reason                                     |
| ---------------------------------------------------------------------------- | ------------------------------------------ |
| Path C: sync engine, Pi service, backups, Tailscale-only endpoint, conflicts | Architecture change; separate plan later   |
| P8 insights                                                                  | Starts after Path C has run for four weeks |
| Vite 5 → latest major (T0.10)                                                | Tool change; needs compatibility evidence  |
| TypeScript 7 / vue-tsc (T0.12)                                               | Research only                              |
| Oxlint (T0.13)                                                               | Conditional on benchmark                   |
| `defu`/`nanoid` runtime follow-up (T0.14)                                    | Changes runtime bundle hash                |
| CI Node version (20 vs 24)                                                   | Owner CI                                   |
| Model-based category suggestions                                             | Excluded (decision 17)                     |

## 7. Tool decisions

- No new dependencies in Path B. Adding one needs an owner decision in §10 first.
- Dexie stays at its current `^4.2.1` range. Path B changes the schema, not the library.
- Vite, Vitest, ESLint, Prettier, `vue-tsc`: unchanged.
- Tesseract: local same-origin paths (F1). Precache exclusion stays deferred.

## 8. Execution

See `PROTOCOL.md` v4.

## 9. Owner touchpoints (complete list)

None

## 10. Decisions (locked)

| ID   | Decision                   | Value                                                       | Source      |
| ---- | -------------------------- | ----------------------------------------------------------- | ----------- |
| BD1  | Base currency              | XOF                                                         | Spec        |
| BD2  | Rate source                | Manual entry only; no network                               | Spec        |
| BD3  | Legacy label-only location | `place_id: null`, label in `place_label_override`           | Spec        |
| BD4  | Legacy date                | Date part of the stored value                               | Spec        |
| BD5  | Missing legacy currency    | XOF                                                         | Spec        |
| BD6  | Currency precision         | ISO 4217 table in `currencyExponents.ts`                    | Spec        |
| BD7  | Budgets                    | Included                                                    | Spec        |
| BD8  | Model-based suggestions    | Excluded                                                    | Spec        |
| BD9  | Pending counter            | Since last successful export                                | Spec        |
| BD10 | Export format              | JSON, `schema_version: 4`, tombstones included              | Spec        |
| BD11 | Rate convention            | `rate_micro` integer, XOF minor units per major unit × 10^6 | Added in v4 |
| BD12 | Legacy `category_source`   | `legacy`                                                    | Added in v4 |

BD11 and BD12 were added in v4. Both are used without waiting for an answer. To change one, edit this table and rerun the affected tasks.

**Path C decisions** (not needed for Path B): Pi endpoint address, conflict table shape, backup schedule. These are recorded when Path C is scheduled.
