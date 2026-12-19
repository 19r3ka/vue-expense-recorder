# Lint and format benchmark — 2026-12-19

Measured on `main` @ `c3c6daf` with Node v24.22.3 after T0.6. Wall times are medians of 3 runs.

## Baseline (main after T0.6)

| Command                | Median wall time | Exit | Result                                        |
| ---------------------- | ---------------- | ---- | --------------------------------------------- |
| `npm run lint`         | 11.465 s         | 1    | 11 problems (5 errors, 6 warnings)            |
| `npm run format:check` | 31.190 s         | 2    | 2 style warnings + 1 `index.html` parse error |

Individual lint runs: 11.465, 11.427, 11.484 s. Individual format runs: 31.499, 31.179, 31.190 s.

## Oxlint benchmark

Run on throwaway local branch `chore/throwaway-oxlint-bench` (not committed) with `oxlint@1.98.0` and `eslint-plugin-oxlint@1.98.0`. Scope: 64 JS/TS files under `src/` and `tests/` (explicit file list; `.vue` files excluded).

| Command                                                             | Median wall time | Exit | Findings   |
| ------------------------------------------------------------------- | ---------------- | ---- | ---------- |
| `oxlint <64 JS/TS files>`                                           | 0.123 s          | 0    | 2 warnings |
| `eslint <64 JS/TS files>` with `oxlint.configs['flat/recommended']` | 5.087 s          | 1    | 1 error    |

Oxlint individual runs: 0.126, 0.122, 0.123 s. ESLint-with-plugin runs: 5.148, 5.085, 5.087 s.

### Issue comparison on the same JS/TS files

Oxlint default run reported:

- `src/composables/useGeolocationMap.ts:37` — `eslint(no-unused-vars)` warning (matches the existing ESLint warning)
- `src/config/vuetify.ts:1` — `unicorn(no-empty-file)` warning (ESLint did not report this)
- It did **not** report `tests/unit/utils/stringUtils.spec.ts:47` — `@typescript-eslint/ban-ts-comment` error (ESLint's remaining finding on JS/TS)

With `eslint-plugin-oxlint` `flat/recommended` disabling overlapping ESLint rules, ESLint on the same 64 files reported only the `ban-ts-comment` error.

## Conclusion for T0.13

- Wall-time reduction on JS/TS is about 97.6% (5.087 s -> 0.123 s), far above the proposed 30% threshold in MAP §10.
- Oxlint did not find the exact same issue set by itself: it matched 1 ESLint finding, added 1 extra warning, and missed 1 ESLint error (`ban-ts-comment`).
- The combined pipeline (Oxlint + ESLint with `eslint-plugin-oxlint`) still catches the missed `ban-ts-comment` via ESLint, but the issue set differs (extra `unicorn(no-empty-file)` unless configured off).
- Parity does not fully meet T0.13's "no new misses" criterion as a standalone replacement. Owner decision needed before T0.13: accept the combined pipeline (with the extra rule configured off if desired) or keep ESLint-only for JS/TS.
