# PROTOCOL.md — brownfield execution protocol

**Scope:** `vue-expense-recorder`. The plan is in `MAP.md`. This file defines how work is done.

## 0. Principles

1. **Automate everything deterministic.** Formatting, linting, types, tests, build, bundle size, secret scanning, and dependency audit run as tools, never as AI work.
2. **AI only for non-deterministic work:** runtime category suggestions (MAP T7.2) and drafted code inside a slice contract. Humans decide invariants and merges.
3. **Batch tasks on one branch.** Consecutive MAP §6 tasks share one branch and one PR. Continue coding on the active branch while it passes verification; do not open a new PR or wait for the owner between micro-tasks. Open or update a PR at a real decision point or when the batch is ready for review. The owner merges. Agents never merge and never edit CI.
4. **Bounded slices.** No module rewrites in one pass.
5. **Only scheduled work.** Start only tasks listed in MAP §6, in order. Tool changes follow MAP §7. Anything else goes to MAP §10 as an open decision.

## 1. Pinned tooling

Versions are authoritative in `package.json` and `package-lock.json`. Do not change a version outside a task that is scheduled for it.

| Tool                                                                                | Version                                   | Role                                            |
| ----------------------------------------------------------------------------------- | ----------------------------------------- | ----------------------------------------------- |
| Node                                                                                | 24.x (local)                              | runtime                                         |
| Vue 3, Vite, TypeScript                                                             | per `package.json`; Vite upgrade in T0.10 | framework, bundler, language                    |
| `vue-tsc`                                                                           | per `package.json`                        | type-check (`npm run type-check`)               |
| ESLint 9 (flat), `typescript-eslint`, `eslint-plugin-vue`, `eslint-config-prettier` | pinned in T0.6                            | lint                                            |
| Prettier 3                                                                          | per `package.json`                        | format                                          |
| husky, lint-staged                                                                  | per `package.json`                        | pre-commit hooks                                |
| Dexie                                                                               | 4.4.7 (verified on npm)                   | IndexedDB                                       |
| vite-plugin-pwa                                                                     | 2.0.0 after T0.9                          | PWA, precache                                   |
| size-limit                                                                          | 14.3.0 (verified on npm)                  | bundle budget, CI                               |
| Vitest                                                                              | per `package.json`                        | unit tests                                      |
| gitleaks                                                                            | pinned at adoption                        | secret scanning, CI                             |
| knip                                                                                | pinned at adoption                        | dead-code report (reviewed, never auto-applied) |

Not in the stack: Biome, Firebase, VueFire, Python tooling (ruff, vulture, mypy, pytest), lefthook, pre-commit, repomix, gitingest. `codeknit` may be used once for planning, never as a gate.

## 2. Gates

**Gate A: pre-commit (husky, lint-staged).** eslint and prettier run on staged files. Blocks the commit on failure.

**Gate B: baseline, before any task starts.**

```
npm run type-check
npm run test:unit
npm run build
```

All three must pass on `main`. If any fails, the only allowed work is fixing the baseline.

**Gate C: CI (owner-controlled).** `npm run lint`, `npm run format:check`, type-check, unit tests, build, `size-limit` budget, `gitleaks detect`, and `npm audit --omit=dev` (fails on reachable high or critical findings). Any failure blocks the merge. The audit step turns on only after T0.14 and T0.14b are merged; before that, CI would fail on known findings that are already tracked.

**Gate D: dead code (periodic).** A `knip` report goes into a PR. A human removes what is confirmed unused. Nothing is deleted automatically.

## 3. Slice contract

Every task PR states:

- `TASK`: the MAP ID, for example `T0.1`
- `ALLOWED_FILES`: explicit paths. Nothing else changes.
- `INVARIANTS`: public signatures, IndexedDB schema version, export format, and existing test assertions that must not change.
- `VERIFY_CMD`: the command listed in the task's MAP §6 entry, or `npm run type-check && npm run test:unit && npm run build` if none is given.

## 4. Characterization rule

Before changing behavior, add tests that pin the current behavior of the touched code. Never edit an existing test assertion without owner approval. Never weaken a failing test to get green.

## 5. Session start (humans and agents)

1. Read `MAP.md` §2 (locked decisions), §6 (tasks), §7 (tool decisions), and §9 (blockers).
2. Pick the next task ID listed in MAP §6. If none fits, stop and ask the owner.
3. Continue on the active batch branch if one exists and its PR is unmerged; otherwise `git switch main && git pull && git switch -c <type>/<batch>-<slug>`, where `<type>` is one of `feat`, `fix`, `docs`, `chore`, `refactor`, `test`. Never work on `main` or `master`. (For example, `fix/T0.1-dashboard-narrowing`.)
4. Run Gate B. If it fails and the task is not the baseline fix, stop.
5. Write the slice contract (§3) and proceed. No separate confirmation gate for tasks already listed in MAP §6. Stop only for files outside `ALLOWED_FILES`, destructive git steps, May tool changes, or approvals required by the harness.
6. Make the change within `ALLOWED_FILES`. Run `VERIFY_CMD`.

## 6. Tool change rule

A task that changes a tool, a major version, or a formatter or linter setting must:

1. Cite its MAP §7 row, which states whether the change is a Must or a May.
2. For a May: have the evidence file in `docs/` (benchmark, audit, or feasibility note) committed in the same PR or an earlier one, and get owner "go" against the threshold in MAP §10.
3. Keep the tool change separate from feature work (its own commit; its own PR only when owner feedback is needed).
4. Record what changed and how to revert it in `docs/versions.md`.

## 7. Failure handling

- `VERIFY_CMD` fails twice on the same change: revert the file (`git checkout -- <file>`), split the task in half, and retry.
- A file outside `ALLOWED_FILES` needs to change: stop, add one line under MAP §9 (blockers), and wait for "go".
- Any destructive git step (`reset`, `force push`, branch delete): show `git status` and the remote state first, then wait for "go".
- A new idea or tool that is not in MAP §6 or §7: add it to MAP §10 as an open decision. Do not start it.

## 8. Finish

- Commit and push to the active batch branch. Update the single batch PR with the slice contracts, commit subjects, and check results.
- Continue to the next MAP §6 task on the same branch unless owner feedback or a real blocker is required. Do not wait for a merge between tasks in the same batch.
- The owner reviews and merges the batch.

## 9. Open items before this protocol is final

- Owner approves MAP §10 decisions.
- Audit findings are tracked in MAP §6 (T0.2, T0.14, T0.14b, T0.15) and §4. This protocol is final once T0.5 is merged.
- Investigate the slow `npm install` (postinstall suspected) before relying on it in CI.
- After `npm ci --ignore-scripts`, run `npx husky` once so the git hooks are installed locally.
