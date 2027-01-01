# C8 CI gates proposal

Status: proposal only. No workflow files or `.github/` files are changed in C8.

## Proposed required checks

Run on pull requests and pushes to `main`, Node 24, with npm cache:

1. Install: `npm ci`
2. Lint: `npm run lint`
3. Format: `npm run format:check`
4. Type-check: `npm run type-check`
5. Unit tests: `npx vitest run`
6. Build: `npm run build`
7. Secret scan: gitleaks `8.30.1` directory scan using `.gitleaks.toml` on a clean tracked-file archive; fail on leaks. Allowlist entries must carry a false-positive decision in the PR.
8. Dependency audit (optional advisory initially): `npm audit --omit=dev`

## Proposed conditional gates

- Bundle budget: enforce `docs/budgets.md` limits after checking `dist/` size; start advisory for one cycle, then required.
- Coverage: run `npx vitest run --coverage --coverage.reporter=text-summary`. Keep advisory until all four metrics meet the 80% thresholds; current measured gaps are recorded in `docs/budgets.md`.
- Knip: run on pull requests as advisory with the current findings decisions in `docs/evidence/C8.md`; promote to required after cleanup or a checked-in baseline config.

## Existing workflow

- Keep `.github/workflows/pages.yml` as the Pages deployment source.
- Do not add secret values to workflow files; gitleaks uses repo config, and Pi service credentials stay outside the repo.
