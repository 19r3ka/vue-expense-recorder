# AGENTS.md — operating contract

This file is the entry point for any AI agent or human working in `vue-expense-recorder`. Read it before touching files.

## Read order and precedence

1. `AGENTS.md` — how to operate in this repo (this file).
2. `MAP.md` — the plan: goal, locked decisions, current state, scheduled tasks, tool decisions, blockers, open decisions.
3. `PROTOCOL.md` — execution rules: gates, slice contract, session start/finish, failure handling.
4. `README.md` — local setup, commands, deployment, known friction.

`MAP.md` and `PROTOCOL.md` are authoritative for what to build and how to execute. If this file or `README.md` conflicts with them, follow `MAP.md` and `PROTOCOL.md`, and report the drift.

`specs/001`–`010`, `.specify/`, and `.gemini/commands/speckit.*` are history from the earlier spec-kit workflow. Do not use them to plan or start new work. `MAP.md` replaces them as the plan.

## Non-negotiables

- Start only tasks listed in `MAP.md` §6, in the order shown. If none fits, stop and ask the owner.
- Consecutive MAP §6 tasks share one branch and one PR. Continue on the active branch; do not open a new PR or wait for the owner per micro-task. The owner merges. Agents never merge, never force-push, and never run destructive git commands.
- Never commit or push to `main` or `master`. Branch prefix must be `feat/`, `fix/`, `docs/`, `chore/`, `refactor/`, or `test/`.
- Never edit `.github/workflows` or other owner-controlled CI. CI changes need a scheduled task and owner control.
- Do not change tools, dependencies, formatter/linter settings, or major versions outside a scheduled `MAP.md` §6/§7 task. Tool changes stay in separate commits with the required evidence (own PR only when owner feedback is needed).
- Change only the files listed in the slice contract's `ALLOWED_FILES`. If another file must change, stop, add it to `MAP.md` §9 as a blocker, and wait for the owner.
- Docs-only maintenance outside `MAP.md` §6 needs owner approval and a `docs/` branch.
- Never weaken, delete, or rewrite existing test assertions to get green. Add characterization tests before changing behavior.
- Never write secrets, credentials, or `.env` contents into the repo or PRs.

## Session checklist

1. Read `MAP.md` §2 (locked decisions), §6 (tasks), §7 (tool decisions), and §9 (blockers).
2. Pick the next task ID from `MAP.md` §6, in order. Stop and ask if none fits.
3. Continue on the active batch branch if one exists and its PR is unmerged; otherwise sync and branch:

   ```sh
   git switch main && git pull
   git switch -c <type>/<batch>-<slug>
   ```

4. Run Gate B on the branch:

   ```sh
   npm run type-check
   npm run test:unit
   npm run build
   ```

   If Gate B fails and the task is not the baseline fix, stop.

5. Write the slice contract and proceed without a separate confirmation gate:

   - `TASK`: MAP ID, e.g. `T0.2`
   - `ALLOWED_FILES`: explicit paths, nothing else changes
   - `INVARIANTS`: public signatures, IndexedDB schema version, export format, existing test assertions
   - `VERIFY_CMD`: the task's verify command, or `npm run type-check && npm run test:unit && npm run build`

6. Make the change within `ALLOWED_FILES`, run `VERIFY_CMD`, commit only the changed paths, push the batch branch, and update the existing PR (or open one if none exists). Then continue with the next `MAP.md` §6 task on the same branch unless owner feedback or a real blocker is required.

Do not ask the owner to repeat "go" for a task already scheduled in `MAP.md` §6, and do not wait for a merge between tasks in the same batch. Owner gates remain for out-of-scope files, destructive actions, May tool changes, and approvals required by the harness.

## Commands and gates

Local setup (Node 24.x is the pinned local runtime):

```sh
npm ci --ignore-scripts
npx husky
```

If npm cannot write its cache, use `npm_config_cache=/tmp/npm-cache`.

Useful commands:

- `npm run dev` — Vite dev server
- `npm run type-check` — `vue-tsc`
- `npm run test:unit` — Vitest
- `npm run build` — type-check + production build
- `npm run preview` — preview built app
- `npm run lint` — currently ESLint 8 with `--fix` (rewrites files; T0.6 replaces it)
- `npm run format` — currently Prettier on `src/` only (T0.6 widens it)

Gates (full detail in `PROTOCOL.md` §2):

- Gate A: pre-commit (husky, lint-staged) runs eslint and prettier on staged files.
- Gate B: baseline before any task (`type-check`, `test:unit`, `build`). Must pass on `main`.
- Gate C: CI (owner-controlled). Not fully implemented yet; `.github/workflows/deploy` currently only deploys `v*` tags.
- Gate D: periodic dead-code report (`knip`), reviewed by a human, never auto-applied.

## Current state

As of `main` @ `3dafc11` (T0.1 merged in PR #2):

- Baseline passes: `npm run type-check`, `npm run test:unit` (87 tests across 14 files), `npm run build`.
- T0.1 is done. Next scheduled task in P0 order: T0.2 — remove `firebase` and `vuefire`.
- Tooling still uses ESLint 8 and legacy `.eslintrc.cjs` until T0.6.
- No `docs/` directory yet; T0.5 creates the audit documentation.
- `npm install` is slow (postinstall); prefer `npm ci --ignore-scripts` followed by `npx husky`.

## Project orientation

- Stack: Vue 3, Vite 5, TypeScript ~5.4, Pinia, Tailwind CSS 4, Dexie (IndexedDB), Zod, Leaflet, Tesseract.js, Vitest. `package.json` and `package-lock.json` are authoritative for versions.
- Target data model and schema decisions: `MAP.md` §5.
- Application code: `src/`; unit tests: `tests/unit/`; OCR assets: `public/tesseract/`.
- Deployment: pushing a `v*` tag triggers `.github/workflows/deploy` to build and publish `dist/` to GitHub Pages. Branch pushes do not deploy.
- Do not commit `node_modules/`, `dist/`, `coverage/`, or local caches.

## Known friction and open decisions

Tracked in `MAP.md` §10. Do not fix outside a scheduled task:

- `.husky/post-commit` runs full Vitest coverage with 80% thresholds plus `jscpd`; current coverage is below threshold, so commits can exit 1 after the commit is created.
- The deploy workflow uses Node 20 while the local pin is Node 24.x.
- `npm run lint` rewrites files until T0.6 lands.

## Reporting

In chat and PRs, report concisely: what changed, how it was verified (exact commands and results), and next steps. PR bodies state the slice contract, commit subjects, and check results — never paste a full diff.
