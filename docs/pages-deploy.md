# GitHub Pages deployment

## Live URL

https://19r3ka.github.io/vue-expense-recorder/

## Build command and environment

```sh
VITE_BASE=/vue-expense-recorder/ npm run build
```

The base defaults to `/` when `VITE_BASE` is unset, so local dev is unchanged.
The production build must set `VITE_BASE=/vue-expense-recorder/` so index assets, the PWA manifest `start_url`/`scope`, and OCR paths resolve under the repository sub-path.

## Verification before deployment

1. Confirm PR #38 is merged to `main`.
2. Run:
   ```sh
   npm ci --ignore-scripts
   npm run type-check
   npx vitest run
   VITE_BASE=/vue-expense-recorder/ npm run build
   ```
   All four commands must exit 0.
3. Confirm every `src`/`href` in `dist/index.html` starts with `/vue-expense-recorder/` (external font URL excepted).
4. Confirm `dist/manifest.webmanifest` has:
   - `start_url`: `/vue-expense-recorder/`
   - `scope`: `/vue-expense-recorder/`
5. Confirm OCR worker/core/lang paths in `src/composables/useOCR.ts` derive from `import.meta.env.BASE_URL`, not a hard-coded `/tesseract/`.

## Phone verification steps

A. Open https://19r3ka.github.io/vue-expense-recorder/ in a fresh browser profile (not the one used on the Pi). Expect: app loads, no console errors about missing assets.

B. Install the app to the home screen. Expect: the app opens standalone at the same URL.

C. Log one expense. Expect: saved and visible after closing and reopening.

D. Allow location, capture a receipt, and confirm OCR text appears. Expect: text appears.

E. Turn on airplane mode, reload, and log one expense. Expect: loads offline and saves.

Owner records pass/fail and device/OS in the PR. The checklist is also in `docs/device-checks/PAGES.md`.

## Rollback

Revert the deployment merge commit on `main`; GitHub Pages redeploys the previous build. Do not create tags or edit the deployment workflow without owner approval.

## Current workflow check

- `.github/workflows/` currently contains only `deploy`; there is no `pages.yml`.
- `deploy` uses `node-version: 20`.
- `deploy` runs `npm run build` without `VITE_BASE`; it must pass `VITE_BASE=/vue-expense-recorder/` for the Pages sub-path build to be correct. The workflow is owner-controlled and was not edited.
