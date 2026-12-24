# Lint and format baseline — 2026-12-19

Recorded after T0.6 migrated to ESLint 9 flat config and Prettier scripts. Existing findings are intentionally not fixed in T0.6; follow-up task: T0.6a.

## Configuration

- ESLint 9.39.5 with `eslint.config.mjs` (flat config), `@eslint/js`, `typescript-eslint`, `eslint-plugin-vue`, `eslint-config-prettier`, `globals`.
- Prettier 3.x with `.prettierrc.json`; scripts `format` and `format:check` now cover the repo (`.`).
- Scripts: `lint` = `eslint . --max-warnings 0`; `lint:fix` = `eslint . --fix`.

## `npm run lint`

Exit code: 1 — **11 problems (5 errors, 6 warnings)**.

| Rule                                | Count | Severity |
| ----------------------------------- | ----- | -------- |
| `@typescript-eslint/ban-ts-comment` | 5     | error    |
| `@typescript-eslint/no-unused-vars` | 6     | warning  |

Error locations (`@ts-ignore` should be `@ts-expect-error`):

- `src/components/dashboard/TransactionItem.vue:73`
- `src/components/map/ExpenseMapCluster.vue:30`
- `src/components/map/ExpenseMapCluster.vue:49`
- `src/components/map/LocationPickerModal.vue:16`
- `tests/unit/utils/stringUtils.spec.ts:47`

Warning locations:

- `src/components/ExpenseFormNew.vue:26` (`TriangleAlert`)
- `src/components/onboarding/SetupModal.vue:16` (`props`)
- `src/components/onboarding/SetupModal.vue:39` (`e`)
- `src/composables/useGeolocationMap.ts:37` (`e`)
- `src/views/DashboardView.vue:14` (`Camera`)
- `src/views/DashboardView.vue:18` (`addMonths`)

## `npm run format:check`

Exit code: 2 — Prettier reports **2 style warnings and 1 parse error**:

- `.prettierrc.json` — style issue
- `.vscode/extensions.json` — style issue
- `index.html` — parse error: `SyntaxError: Unexpected closing tag "html"` at 13:1

`npm run format` / `format:check` now run against `.`; the previous script only covered `src/`.

## Path A measurements — 2026-12-24

### A0.3 baseline (before fixes, `main` @ `ad6ca4c`)

- `npm run lint`: exit 1 — 7 problems (1 error, 6 warnings).
- `npm run format:check`: exit 2 — 2 style warnings (`.prettierrc.json`, `.vscode/extensions.json`) and 1 parse error (`index.html`: missing closing `</head>`).

### A2.6 after Path A cleanup

- `npm run lint`: exit 0 — 0 problems.
- `npm run format:check`: exit 0 — all matched files formatted.
- `npm run type-check`: exit 0.
- `npx vitest run`: exit 0 — 26 files, 140 tests at A2.6.
- `npm run build`: exit 0.
