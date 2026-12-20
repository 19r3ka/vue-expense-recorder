# Dependency version audit — 2026-12-19

Audit for T0.8 on `main` @ `fddf9b6` (run with `npm outdated`, `npm view`, and upstream migration/release notes). No package changes were made in this task.

## Current vs latest

| Package           | package.json | Installed | Wanted | Latest                   | Candidate           |
| ----------------- | ------------ | --------- | ------ | ------------------------ | ------------------- |
| `vite-plugin-pwa` | `^2.0.0`     | 2.0.0     | 2.0.0  | 2.0.0                    | T0.9 done           |
| `vite`            | `^8.4.4`     | 8.4.4     | 8.4.4  | 8.4.4                    | T0.10 done          |
| `vitest`          | `^4.0.16`    | 4.0.16    | 4.1.12 | 5.1.2                    | later               |
| `vue-tsc`         | `^2.0.6`     | 2.0.7     | 2.2.12 | 3.4.3                    | before/with TS work |
| `typescript`      | `~5.9.3`     | 5.9.3     | 5.9.3  | 7.1.2 (6.0.3 latest 6.x) | T0.12 only          |

## Breaking changes that apply

### `vite-plugin-pwa` 1.2.0 -> 2.0.0

- v2.0.0 requires Node >= 20.19.0. Peer Vite range is 3.1 through 8, so it can land before or after Vite 8.
- v2.0.0 release raises the `@vite-pwa/assets-generator` peer to `^2.0.0`.
- T0.9 must still check the advisory range and confirm 2.0.0 is unaffected; verify build, service worker registration, offline preview, and precache size.
- Sources: release v2.0.0 and `README.md` at tag v2.0.0 — https://github.com/vite-pwa/vite-plugin-pwa/releases/tag/v2.0.0, https://github.com/vite-pwa/vite-plugin-pwa/blob/v2.0.0/README.md (retrieved 2026-12-19).

#### T0.9 upgrade record (2026-12-19)

- Installed `vite-plugin-pwa@2.0.0` (latest published; no 2.1.x exists on npm). `npm audit --omit=dev` after upgrade lists no `vite-plugin-pwa` or `workbox-*` findings (only defu/nanoid via runtime radix-vue/reka-ui remain). The MAP's cited 2.0.0–2.1.7 range does not match the registry/audit result; flag for reconciliation.
- `npm run build` PASS with PWA v2.0.0, generateSW mode.
- Precache size: **58 entries, 46,524.21 KiB** (includes 13 `assets/*` entries plus index, registerSW, manifest, tesseract assets).
- `npm run preview` served `/vue-expense-recorder/`, `index.html`, `sw.js`, `registerSW.js`, and `manifest.webmanifest` with HTTP 200. Generated `registerSW.js` registers `/vue-expense-recorder/sw.js`; all 58 precache URLs exist under `dist/` (no missing entries). No headless browser is installed in the sandbox, so the browser-level offline reload/install prompt was not exercised.

### Vite 5 -> 8

- Vite 6: Environment API internal refactor; custom `resolve.conditions` must include new defaults (this project does not set it); JSON stringify defaults to `'auto'`; more HTML asset references supported.
- Vite 7: Node 20.19+ / 22.12+ required (Node 18 dropped); default `build.target` is `baseline-widely-available` (this project overrides with `target: 'esnext'`); Sass legacy API and `splitVendorChunkPlugin` removed (neither is used).
- Vite 8: Rolldown replaces Rollup and Oxc replaces esbuild for transforms/minification/dependency optimization; `optimizeDeps.esbuildOptions` is deprecated in favor of `rolldownOptions` (not used here); CSS minification moves to Lightning CSS by default; CJS interop is more consistent; default browser target updates again.
- Main migration risk is plugin compatibility, not `vite.config.ts`: `@vitejs/plugin-vue` 5.0.4 peers only on Vite 5, so pair Vite 8 with `@vitejs/plugin-vue` 6.1.2 (peer Vite 5–8). `vite-plugin-vue-devtools` 8.2.1 peers on Vite 6–8 (currently 7.0.25). `base`, alias, `build.target: 'esnext'`, and `outDir` need no Vite 8 migration.
- Sources: Vite migration guides for v5->v6, v6->v7, v7->v8 — https://github.com/vitejs/vite/blob/v6.0.0/docs/guide/migration.md, https://github.com/vitejs/vite/blob/v7.0.0/docs/guide/migration.md, https://github.com/vitejs/vite/blob/main/docs/guide/migration.md (retrieved 2026-12-19).

### Vitest 4 -> 5

- Vitest 5 requires Node 22.12+ and Vite 6.4+ (peer `vite` ^6.4 || ^7 || ^8). Local Node is 24.x, so this is compatible once Vite is upgraded. `@vitest/coverage-v8` must move to 5.1.2 alongside Vitest.
- Breaking changes that may apply: mocks are cleared by default before each test; `sequential` test/suite options removed (use `concurrent: false`); `toHaveTextContent` is strict (use `toMatchTextContent`); config lookup no longer searches ancestor directories; hoistable methods must be top-level; default `attachmentsDir` moves to `.vitest/attachments/`; inline `expect`/runner changes. This project does not use `sequential`, `test.for`, `toHaveTextContent`, or attachments; review mock-dependent tests when upgrading.
- Source: Vitest v5.0.0 release notes — https://github.com/vitest-dev/vitest/releases/tag/v5.0.0 (retrieved 2026-12-19).

### `vue-tsc` 2 -> 3

- v3 drops Vue 2 and `vue-class-component` (not used here); hybrid mode is always on; new optional TSConfig strictness flags (`strictSlotChildren`, `strictVModel`, `strictCssModules`, `resolveStyleImports`); VS Code setting names changed; v3 requires TypeScript >= 5.0. The project is Vue 3 only, so the main concerns are verifying `vue-tsc --build --force` and `.vue` diagnostics.
- Source: language-tools v3.0.0 release — https://github.com/vuejs/language-tools/releases/tag/v3.0.0 (retrieved 2026-12-19).

### TypeScript 5.4 -> 6/7

- TypeScript 6.0 is the final JavaScript-based release and introduces default/deprecation changes (including `strict` true by default, `module` default `esnext`, `types` default `[]`, `rootDir` default `./`; `module` where `namespace` is expected is a hard deprecation; options deprecated in 6 are removed in 7).
- TypeScript 7.x is the Go-native compiler: much faster builds, adopts TS 6 defaults, and turns deprecated flags/constructs into hard errors. It does not support `baseUrl`; this repo sets `baseUrl` in `tsconfig.json` and `tsconfig.app.json`.
- `vue-tsc` support for TS 7 is the open toolchain question and is the purpose of T0.12. Do not upgrade TypeScript in T0.8; keep `~5.4.0` until T0.12 reports.
- Sources: TypeScript 6.0 and 7.0 release announcements — https://devblogs.microsoft.com/typescript/announcing-typescript-6-0/ and https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/ (retrieved via search snippets, 2026-12-19).

#### T0.10 upgrade record (2026-12-19)

- Installed Vite 8.4.4, `@vitejs/plugin-vue@6.1.2`, and `vite-plugin-vue-devtools@8.2.1`. Vite 8 uses Rolldown/Oxc; no `vite.config.ts` changes were required (`base`, alias, `build.target: 'esnext'`, `outDir`, and PWA config remain valid).
- TypeScript upgraded 5.4.3 -> 5.9.3 (`~5.9.3`) because `@vitejs/plugin-vue@6.1.2`'s `.d.mts` uses string-literal export-name syntax that TS 5.4 cannot parse. `vue-tsc` remains 2.0.7 and passes; TS 6/7 remains deferred to T0.12.
- Vitest 4.0.16 still runs with its nested Vite 7.3.0; all tests pass. Vitest 5 upgrade remains a separate later task per T0.8.
- `npm run dev`: Vite 8.4.4 ready in ~1.6 s, app served at `/vue-expense-recorder/` with HTTP 200.
- `npm run build`: PASS in ~9.7 s; PWA v2.0.0 generateSW, precache **67 entries / 46,512.33 KiB** (was 58 entries before Vite 8 due to changed Rolldown chunking). Known warnings: >500 kB chunk, ineffective dynamic import of `currencies.json`, and pre-existing malformed `<head>` in `index.html`.
- `npm run preview`: served `/vue-expense-recorder/`, `sw.js`, and `manifest.webmanifest` with HTTP 200.
- `npm run type-check` PASS; `npm run test:unit` PASS (88 tests / 14 files); `npm audit --omit=dev` still only lists defu/nanoid via radix-vue/reka-ui.
- Revert: restore `package.json`/`package-lock.json` to the T0.9 commit or pin `vite@5.2.8`, `@vitejs/plugin-vue@5.0.4`, `vite-plugin-vue-devtools@7.0.25`, and `typescript@5.4.3`.

#### T0.11 OCR assets record (2026-12-19)

- Removed the 6 relaxed-SIMD Tesseract core files (`tesseract-core-relaxedsimd*.{js,wasm,wasm.js}`).
- `vite.config.ts`: removed all Tesseract `additionalManifestEntries` and added `globIgnores: ['tesseract/**']`; Tesseract assets are no longer precached.
- `src/composables/useOCR.ts`: loads `worker.min.js`, `eng.traineddata.gz`, and the LSTM core on demand from `${BASE_URL}tesseract`; feature-detects WebAssembly SIMD and selects `tesseract-core-simd-lstm.wasm.js` or the basic `tesseract-core-lstm.wasm.js` fallback.
- `npm run build`: PASS; precache dropped from **67 entries / 46,512.33 KiB** to **27 entries / 1,222.01 KiB**; `dist/sw.js` contains **0** `tesseract/*` URLs.
- `npm run type-check` PASS; `npm run test:unit` PASS (88 tests / 14 files).
- Manual Android/iOS OCR check is still required on a real device (no browser/device available in the sandbox).

## Recommended order

1. **T0.9 — `vite-plugin-pwa` 2.0.0**: check advisory range first, then upgrade and verify build/offline/precache. Node requirement is already met locally (Node 24).
2. **T0.10 — Vite 8.4.4**: upgrade Vite together with compatible plugins (`@vitejs/plugin-vue` 6.1.2, `vite-plugin-vue-devtools` 8.2.1 if kept); verify dev, build, preview, and unit tests. Ensure CI/deploy Node is >= 20.19.
3. **Vitest 5.1.2**: after Vite is on >= 6.4; move `@vitest/coverage-v8` to 5.1.2 and run the full test suite, checking mock-dependent tests.
4. **`vue-tsc` 3.4.3**: upgrade separately after Vite/Vitest (peer TypeScript >= 5.0), verify `npm run type-check` and Vue diagnostics.
5. **TypeScript**: defer to **T0.12** feasibility study; do not adopt TS 6/7 yet. If TS 7 is later approved, replace `baseUrl` usage and re-verify `vue-tsc` before changing the compiler major.

## Notes

- `npm outdated` also lists other packages outside this task's scope (e.g. ESLint 10, Pinia 4, Vue Router 5); do not bundle them with T0.8/T0.9/T0.10.
- Local Node is 24.x; the deploy workflow still uses Node 20 (tracked in MAP §10 item 11) and must be >= 20.19 for Vite 7/8 and PWA 2.
