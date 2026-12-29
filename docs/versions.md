# Path C toolchain versions (C1)

Baseline on `chore/c1-toolchain` at `docs/c0-spike` `68e7095` (2026-12-29):

- `npm run type-check`: exit 0
- `npx vitest run`: exit 0 — 66 files, 217 tests
- `npm run build`: exit 0 — PWA 62 precache entries

Registry versions were checked from npm on 2026-12-29.

| Tool                       | Before                     | Target / after C1.2                    | Registry latest                                           | Decision                                                                            |
| -------------------------- | -------------------------- | -------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Node                       | 26.13.1 local (observed)   | 24.x Pi runtime per MAP P2; CI Node 20 | Node 24 is the locked Pi line; local observation v26.13.1 | Record only; no local runtime change                                                |
| npm                        | 11.20.0                    | 11.20.0                                | 12.2.3                                                    | Keep; global npm upgrade not required                                               |
| Vite                       | 5.2.8 installed (`^5.1.6`) | 8.4.6 (`^8.4.6`)                       | 8.4.6                                                     | Upgraded to stable target                                                           |
| Vitest                     | 4.0.16 (`^4.0.16`)         | 5.1.2 (`^5.1.2`)                       | 5.1.2                                                     | Upgraded with Vite                                                                  |
| `@vitest/coverage-v8`      | 4.0.16 (`^4.0.16`)         | 5.1.2 (`^5.1.2`)                       | 5.1.2                                                     | Upgraded with Vitest                                                                |
| `vue-tsc`                  | 2.0.7 installed (`^2.0.6`) | 3.4.5 (`^3.4.5`)                       | 3.4.5                                                     | Upgraded after Vite/Vitest                                                          |
| TypeScript                 | 5.4.3 installed (`~5.4.0`) | 5.9.3 (`^5.9.3`)                       | 7.1.2 (5.x latest 5.9.3)                                  | Upgraded to latest 5.x; required for `@vitejs/plugin-vue` 6 typings and `vue-tsc` 3 |
| `@vitejs/plugin-vue`       | `^5.0.4`                   | 6.1.2 (`^6.1.2`)                       | 6.1.2                                                     | Upgraded for Vite 8 peer range                                                      |
| `vite-plugin-vue-devtools` | `^7.0.18`                  | 8.2.1 (`^8.2.1`)                       | 8.2.1                                                     | Upgraded for Vite 8 peer range                                                      |
| `vite-plugin-pwa`          | 2.0.0                      | 2.0.0                                  | 2.0.0                                                     | Already target                                                                      |

## C1.2 upgrade result

- `npm --prefix . run type-check`: exit 0
- `npm --prefix . run test:unit -- --run`: exit 0 — 66 files, 217 tests
- `npm --prefix . run build`: exit 0 — PWA 75 precache entries (46,520.92 KiB)
- Required compatibility changes: `vitest.config.ts` sets `testTimeout`/`hookTimeout` to 20000ms for the slower Vitest 5/jsdom run; `vite.config.ts` casts `chunks` for TypeScript 5.9 `Buffer.concat` typing; `@types/node` moved to `^20.19.0` for Vite 8 peer range; `vue-eslint-parser` added as an explicit devDependency required by `eslint-plugin-vue` pre-commit linting. No assertions changed.

## C1.3 deprecation check

- `radix-vue` 1.9.17 and `reka-ui` 2.7.0 remain current; both pull `defu@6.1.4`; `radix-vue` pulls `nanoid@5.1.6`.
- TypeScript compiler options: `tsconfig` files use `baseUrl`/`paths`, `composite`, `extends @vue/tsconfig`; no removed/erroring options under TypeScript 5.9.3. No TypeScript 6/7 migration in C1.
- No changes required beyond the C1.2 type/config compatibility fixes.
