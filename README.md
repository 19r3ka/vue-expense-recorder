# vue-expense-recorder

Phone-first offline expense logger (PWA). Vue 3 + Vite + TypeScript, IndexedDB via Dexie, Leaflet maps, and Tesseract OCR.

## Start here

Read in this order before changing anything:

1. `AGENTS.md` — operating contract for AI agents and humans.
2. `MAP.md` — goal, locked decisions, current state, scheduled tasks, tool decisions, blockers, open decisions.
3. `PROTOCOL.md` — execution rules, gates, slice contract, session start/finish.
4. `README.md` — local setup and commands.

`MAP.md` is the plan. `PROTOCOL.md` is how work is done. `specs/001`–`010`, `.specify/`, and `.gemini/commands/speckit.*` are history from the earlier spec-kit workflow; do not use them to plan or start new work.

## Operating rules

- Only start tasks listed in `MAP.md` §6, in order. If none fits, stop and ask the owner.
- One task, one branch, one PR. Branch prefix must be `feat/`, `fix/`, `docs/`, `chore/`, `refactor/`, or `test/`. Never commit or push to `main` or `master`. The owner merges.
- Do not edit `.github/workflows` (owner-controlled CI) or change tools/dependencies outside a scheduled MAP §6/§7 task.
- Before a task, run Gate B (`npm run type-check`, `npm run test:unit`, `npm run build`). After, run the task's `VERIFY_CMD` and record the results in the PR. Write the slice contract and proceed; no separate "go" gate for tasks already listed in `MAP.md` §6.
- Docs-only maintenance outside `MAP.md` §6 needs owner approval and a `docs/` branch.

## Local setup

Node 24.x is the pinned local runtime.

```sh
npm ci --ignore-scripts
npx husky
```

If npm cannot write its cache (read-only home), use a writable cache:

```sh
npm_config_cache=/tmp/npm-cache npm ci --ignore-scripts
```

Avoid plain `npm install` unless you intentionally need postinstall; it is slow in this repo (`MAP.md` §4).

## Commands

- `npm run dev` — Vite dev server
- `npm run type-check` — `vue-tsc`
- `npm run test:unit` — Vitest (currently 87 tests across 14 files)
- `npm run build` — type-check + production build
- `npm run preview` — preview the built app
- `npm run lint` — currently ESLint 8 with `--fix` (rewrites files; T0.6 replaces it)
- `npm run format` — currently Prettier on `src/` only (T0.6 widens it)

Gate B baseline on `main` after T0.1: `type-check`, `test:unit`, and `build` pass.

Gate C CI is not fully set up yet; `.github/workflows/deploy` only deploys `v*` tags to GitHub Pages.

## Known friction

Do not fix these outside a scheduled task:

- `.husky/post-commit` runs `vitest --coverage` with 80% thresholds and `jscpd`. Current coverage is below threshold, so commits can exit 1 after the commit is created. Tracked in `MAP.md` §10.
- The deploy workflow uses Node 20 while the local pin is Node 24.x. Tracked in `MAP.md` §10; CI is owner-controlled.
- `npm run lint` rewrites files until T0.6 lands.

- Dev logging for phone testing: `docs/dev-logging.md` (`logs/dev.log`, `logs/client.log`, systemd user unit in `deploy/expense-tracker-dev.service`).
- Dev seed expenses: `docs/dev-seeding.md` (`/?seed=120` in dev; replaces only `seed-user` rows).

## Deployment

Pushing a `v*` tag triggers `.github/workflows/deploy`, which builds and publishes `dist/` to GitHub Pages. Branch pushes do not deploy.
