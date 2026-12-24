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

- Only start phases listed in `MAP.md` §6, in order. If none fits, stop and ask the owner.
- One phase, one branch, one PR. Each task inside a phase is one commit. Branch prefix must be `feat/`, `fix/`, `docs/`, `chore/`, `refactor/`, or `test/`. Never commit or push to `main` or `master`. The owner merges.
- Do not edit `.github/workflows` (owner-controlled CI) or change tools/dependencies outside a scheduled MAP §6/§7 task.
- Before a phase, run Gate B once (`npm run type-check`, `npx vitest run`, `npm run build`). At phase end, run the phase VERIFY and record the results in the PR.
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
- `npm run test:unit` — Vitest watch mode; use `npx vitest run` for a one-off run (currently 27 files, 144 tests)
- `npm run build` — type-check + production build
- `npm run preview` — preview the built app
- `npm run lint` — `eslint . --max-warnings 0` (check only)
- `npm run format` — Prettier write across the repo
- `npm run format:check` — Prettier check across the repo

Gate B baseline on the Path A stack: `type-check`, `npx vitest run`, and `build` pass.

Gate C CI is not fully set up yet; `.github/workflows/deploy` only deploys `v*` tags to GitHub Pages.

## Known friction

Do not fix these outside a scheduled task:

- `.husky/post-commit` runs `vitest --coverage` with 80% thresholds and `jscpd`. Current coverage is below threshold, so commits can exit 1 after the commit is created. Tracked in `MAP.md` §10.
- The deploy workflow uses Node 20 while the local pin is Node 24.x. Tracked in `MAP.md` §10; CI is owner-controlled.

- Dev logging for phone testing: `docs/dev-logging.md` (`logs/dev.log`, `logs/client.log`, systemd user unit in `deploy/expense-tracker-dev.service`).
- Dev seed expenses: `docs/dev-seeding.md` (`/?seed=120` in dev; replaces only `seed-user` rows).

## Deployment

Pushing a `v*` tag triggers `.github/workflows/deploy`, which builds and publishes `dist/` to GitHub Pages. Branch pushes do not deploy.
