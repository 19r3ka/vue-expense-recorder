# Path C toolchain versions (C1)

Baseline on `chore/c1-toolchain` at `docs/c0-spike` `68e7095` (2026-12-29):

- `npm run type-check`: exit 0
- `npx vitest run`: exit 0 — 66 files, 217 tests
- `npm run build`: exit 0 — PWA 62 precache entries

Registry versions were checked from npm on 2026-12-29.

| Tool                       | Current                    | Target                                 | Registry latest                                           | Decision                                               |
| -------------------------- | -------------------------- | -------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------ |
| Node                       | 26.13.1 local (observed)   | 24.x Pi runtime per MAP P2; CI Node 20 | Node 24 is the locked Pi line; local observation v26.13.1 | Record only; no local runtime change                   |
| npm                        | 11.20.0                    | 11.20.0                                | 12.2.3                                                    | Keep; package-manager global upgrade not needed for C1 |
| Vite                       | 5.2.8 installed (`^5.1.6`) | 8.4.6                                  | 8.4.6                                                     | Upgrade to stable target                               |
| Vitest                     | 4.0.16                     | 5.1.2                                  | 5.1.2                                                     | Upgrade with Vite                                      |
| `@vitest/coverage-v8`      | 4.0.16                     | 5.1.2                                  | 5.1.2                                                     | Upgrade with Vitest                                    |
| `vue-tsc`                  | 2.0.7 installed (`^2.0.6`) | 3.4.5                                  | 3.4.5                                                     | Upgrade after Vite/Vitest                              |
| TypeScript                 | 5.4.3 installed (`~5.4.0`) | keep 5.4.x                             | 7.x line                                                  | Keep; C1.3 checks required options only                |
| `@vitejs/plugin-vue`       | `^5.0.4`                   | 6.1.2                                  | 6.1.2                                                     | Upgrade for Vite 8 peer range                          |
| `vite-plugin-vue-devtools` | `^7.0.18`                  | 8.2.1                                  | 8.2.1                                                     | Upgrade for Vite 8 peer range                          |
| `vite-plugin-pwa`          | 2.0.0                      | 2.0.0                                  | 2.0.0                                                     | Already target                                         |
