# vue-expense-recorder Development Guidelines

Auto-generated from all feature plans. Last updated: 2025-12-23

## Active Technologies

- TypeScript 5.4, Vue 3.4 + Pinia (State Management), Tailwind CSS (Grid/Styling), ApexCharts (Trend lines), Headless UI (Simulator interactions)
- IndexedDB via Dexie.js (Current Monthly Data)
- Leaflet + Leaflet.markercluster (Maps & Clustering)

- TypeScript 5.4, Vue 3.4 + Pinia (State/Analytics), Tailwind CSS (Grid/Styling), Headless UI (Simulator Modal), Lucide Vue Next (Icons).
- IndexedDB (via Dexie.js) for historical data access.

- TypeScript 5.4, Vue 3.4 + Dexie.js (Storage), Zod (Validation), Pinia (State), Tailwind CSS (Styling), Radix Vue (UI).

- TypeScript 5.4, Vue 3.5 + Zod, Dexie.js, Pinia, Tailwind CSS, shadcn-vue
- IndexedDB (via Dexie.js)

- TypeScript 5.4, Vue 3.4 + Zod (Validation), Dexie.js (IndexedDB), Pinia (State Management), Vue 3.4 (UI)

## Project Structure

```text
src/
  views/
    DashboardView.vue
    BudgetView.vue
    StatsView.vue
    SettingsView.vue
```

## Routes

- `/`: Dashboard (Ledger)
- `/stats`: Statistics & Analytics (Placeholder)
- `/budget`: Budgeting (Placeholder)
- `/settings`: Settings (Placeholder)

## Commands

npm test && npm run lint

## Code Style

TypeScript 5.4, Vue 3.4: Follow standard conventions

## Recent Changes

- 005-expense-geo-map: Added TypeScript 5.4, Vue 3.4 + `leaflet`, `leaflet.markercluster`, `@vue-leaflet/vue-leaflet`, `dexie`, `pinia`

- 004-visual-insights-dashboard: Added TypeScript 5.4, Vue 3.4 + Pinia (State Management), Tailwind CSS (Grid/Styling), ApexCharts (Trend lines), @headlessui/vue (Simulator interactions)

- 004-visual-insights-dashboard: Added TypeScript 5.4, Vue 3.4 + Pinia (State/Analytics), Tailwind CSS (Grid/Styling), @headlessui/vue (Simulator Modal), Lucide Vue Next (Icons).

<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
