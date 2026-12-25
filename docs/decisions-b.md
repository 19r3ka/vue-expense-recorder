# Path B locked decisions and evidence

## Locked decisions (MAP §10)

| ID   | Decision                   | Value                                                       | Status |
| ---- | -------------------------- | ----------------------------------------------------------- | ------ |
| BD1  | Base currency              | XOF                                                         | locked |
| BD2  | Rate source                | Manual entry only; no network                               | locked |
| BD3  | Legacy label-only location | `place_id: null`, label in `place_label_override`           | locked |
| BD4  | Legacy date                | Date part of the stored value                               | locked |
| BD5  | Missing legacy currency    | XOF                                                         | locked |
| BD6  | Currency precision         | ISO 4217 table in `currencyExponents.ts`                    | locked |
| BD7  | Budgets                    | Included                                                    | locked |
| BD8  | Model-based suggestions    | Excluded                                                    | locked |
| BD9  | Pending counter            | Since last successful export                                | locked |
| BD10 | Export format              | JSON, `schema_version: 4`, tombstones included              | locked |
| BD11 | Rate convention            | `rate_micro` integer, XOF minor units per major unit × 10^6 | locked |
| BD12 | Legacy `category_source`   | `legacy`                                                    | locked |

## Gate B baseline (B0.3, 2026-12-25)

| Command              | Exit code | Result                        |
| -------------------- | --------- | ----------------------------- |
| `npm run type-check` | 0         | pass                          |
| `npx vitest run`     | 0         | 27 files, 144 tests passed    |
| `npm run build`      | 0         | pass; PWA 58 precache entries |

## F1.1 OCR worker call (current)

- `src/composables/useOCR.ts:18-25`: derives same-origin local base from `import.meta.env.BASE_URL` + `tesseract/`; calls `createWorker('eng', undefined, { workerPath, corePath, langPath })`.

## B6.1 Budgets characterization

- `src/stores/budgets.ts`: stores Budget[] in memory; `fetchBudgets` reads `db.budgets.toArray`; `saveBudget` validates with BudgetSchema and puts/updates; `getBudgetFor` finds by categoryId (null = global). No spent/status calculation existed.
- `BudgetSummaryCard.vue`: props remaining, cap, currency, healthScore; computes utilization `((cap - remaining)/cap)*100` inline; no status thresholds.
