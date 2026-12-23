# Dev expense seeding

Dev-only seeding for exercising dashboard, analytics, list, map, and edit flows with realistic data.

## Re-seed from the phone/browser

Open the app URL with `?seed` (or `?seed=<count>`):

`http://localhost:4173/vue-expense-recorder/?seed=120`

- Default count is `120` (at least 100); counts are capped at `1000`.
- Optional random non-XOF currencies: `?seed=120&currency=random` (or `?currency=random` for default count). Currencies are chosen per expense from `USD`, `EUR`, `GBP`, `NGN`, `GHS`, `ZAR`, `KES`, `CAD`, `AUD`, `CHF`, `JPY`, `CNY`; omitted means `XOF`.
- The `seed` and `currency` query params are stripped from the address bar immediately after triggering, so refreshes do not re-seed and the UI stays clean.
- Only expenses with `userId: seed-user` are replaced. Manually created expenses are preserved.
- After seeding, the Pinia expense store is refreshed automatically so the dashboard updates.

## Seeded shape

- `120` expenses spread over the last `90` days, all in `XOF` by default, or random non-XOF currencies with `currency=random`.
- Covers all `CATEGORIES`, with 1–3 line items per expense, valid UUIDs, matching item/expense totals, and occasional Lomé locations for map/location flows.
- Deterministic content via a fixed RNG seed; dates are relative to the trigger time. Each seed run creates fresh UUIDs.

## Implementation

- `src/db/seed.ts` — `generateSeedExpenses`, `seedExpenses`, constants.
- `src/utils/devSeed.ts` — dev URL trigger and count parsing.
- `src/main.ts` — triggers only in `import.meta.env.DEV`.
- Production builds never trigger seeding; no seed UI is added.

## Verify

- Open `/?seed=120`, confirm `[dev-seed] seeded 120 expenses` appears in `logs/client.log` and `/` updates without a manual reload.
- Open `/?seed=120` again: still `120` seeded expenses (not 240), manual expenses retained.
- `npm run type-check && npm run test:unit && npm run build`.
