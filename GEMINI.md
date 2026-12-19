# vue-expense-recorder AI operating guide

Read `MAP.md` and `PROTOCOL.md` before any change. They supersede this file, `README.md`, `.specify/`, `specs/001`–`010`, and `.gemini/commands/speckit.*`. Do not start work from spec-kit history.

## Current state (main @ 3dafc11)

- T0.1 merged (PR #2); baseline passes: `npm run type-check`, `npm run test:unit` (87 tests / 14 files), `npm run build`.
- Next scheduled task: T0.2 — remove `firebase` and `vuefire` (`MAP.md` §6).
- Tooling still uses ESLint 8 and legacy `.eslintrc.cjs` until T0.6; `npm run lint` has `--fix`, and `npm run format` covers `src/` only.
- No `docs/` directory yet; T0.5 creates the audit docs.

## How to operate

1. Read `MAP.md` §2 (locked decisions), §6 (tasks), §7 (tool decisions), and §9 (blockers).
2. Pick exactly one task from `MAP.md` §6 in the listed order. If none fits, stop and ask the owner.
3. Branch: `git switch main && git pull && git switch -c <type>/<id>-<slug>` where `<type>` is `feat|fix|docs|chore|refactor|test`.
4. Run Gate B: `npm run type-check && npm run test:unit && npm run build`.
5. Write the slice contract (`TASK`, `ALLOWED_FILES`, `INVARIANTS`, `VERIFY_CMD`) and wait for the owner's "go".
6. Change only `ALLOWED_FILES`, run `VERIFY_CMD`, commit, push, and open the PR. The owner merges.

## Stack (package.json is authoritative)

Vue 3, Vite 5, TypeScript ~5.4, Pinia, Tailwind CSS 4, Dexie, Zod, Leaflet, Tesseract.js, Vitest. Local Node is 24.x; the deploy workflow uses Node 20 (drift tracked in `MAP.md` §10).

## Commands

- `npm ci --ignore-scripts && npx husky`
- `npm run dev`
- `npm run type-check`
- `npm run test:unit`
- `npm run build`
- `npm run preview`

## Hard stops

Never edit `.github/workflows`, commit or push to `main`/`master`, change dependencies or tools outside a scheduled task, auto-fix the lint baseline, weaken existing tests, or merge.
