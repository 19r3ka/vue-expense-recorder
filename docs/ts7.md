# TypeScript 7 and `vue-tsc` feasibility — 2026-12-19

T0.12 research only. No package changes were made.

## Current project state

- TypeScript `~5.9.3` (upgraded in T0.10 to satisfy `@vitejs/plugin-vue@6.1.2` declaration syntax).
- `vue-tsc` 2.0.7 (released line at T0.8 audit: latest 3.4.3).
- `tsconfig.json` and `tsconfig.app.json` still use `baseUrl` + `paths`.

## Evidence

- TypeScript 7.0 is the Go-native compiler. It is not a drop-in for tools that use the TypeScript JS compiler API: TS 7.0 shipped no programmatic API/tsserver plugin mechanism, so language servers and `vue-tsc` could not use it directly (language-tools issue #5381; comments through Jul–Aug 2026).
- The issue tracker still recorded "vue-tsc does not work with TypeScript 7" in Aug 2026; the maintainer guidance was to use the separate `typescript-native-bridge` until the upstream TypeScript 7.1 interface is available (language-tools issue #6156, Aug 11, 2026).
- Language-tools v3.3.14 (published before v3.4.3) includes a fix for literal bindings on TS 7.1, but the current v3.4.3 release notes do not declare TS 7 support; its `packages/tsc` README only says "Requires TypeScript 5.0.0 or higher" (no TS 7 support statement).
- As of Dec 7, 2026, maintainers answered the TS 7/content-mapper question: a Vue content mapper exists only as `@vue/content-mapper` **4.0.0 alpha**; with **TypeScript 7.1** and `tsc --runExternalCode` it type-checks `.vue` files. `vue-tsc` 3.x remains the released line and keeps receiving fixes (language-tools issue #6167).
- TypeScript 7 also removes/renames options that affect this project: `baseUrl` is no longer supported, and TS 7 adopts TS 6 defaults/hard errors for deprecated flags. This project uses `baseUrl` in `tsconfig.json` and `tsconfig.app.json`.

## Recommendation

**Do not migrate this project to TypeScript 7 yet.**

- Keep TypeScript `~5.9.3` and `vue-tsc` 2.0.7 for now; the current baseline passes.
- `vue-tsc` 3.4.3 does not provide a stable drop-in TS 7 path; TS 7 requires the alpha `@vue/content-mapper` 4.x / `tsc --runExternalCode` workflow or `typescript-native-bridge`.
- Revisit when the Vue content mapper is stable (non-alpha) or `vue-tsc` officially supports TS 7. If a spike is approved, do it on a throwaway branch with TypeScript 7.1 + the content mapper, remove `baseUrl` in favour of `paths` migration, and compare `vue-tsc` output before changing the main toolchain.

## Sources (retrieved 2026-12-19)

- https://github.com/vuejs/language-tools/issues/5381
- https://github.com/vuejs/language-tools/issues/6156
- https://github.com/vuejs/language-tools/issues/6167
- https://github.com/vuejs/language-tools/releases/tag/v3.0.0 and current releases page
- https://github.com/vuejs/language-tools/blob/master/packages/tsc/README.md
