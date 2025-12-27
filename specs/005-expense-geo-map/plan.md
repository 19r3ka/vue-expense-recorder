# Implementation Plan: Expense Geo-Map Visualization

**Branch**: `005-expense-geo-map` | **Date**: 2025-12-26 | **Spec**: [specs/005-expense-geo-map/spec.md](../spec.md)
**Input**: Feature specification from `specs/005-expense-geo-map/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

The feature introduces a geolocation capability to the expense tracker. Users can tag expenses with a location via an interactive map (using Leaflet) in a modal during creation/editing. A new "Map View" in the dashboard allows visualizing expenses as clustered markers (using Leaflet.markercluster). Coordinates are stored in IndexedDB (Dexie.js), while address resolution is handled asynchronously via Nominatim (OpenStreetMap).

## Technical Context

**Language/Version**: TypeScript 5.4, Vue 3.4
**Primary Dependencies**: `leaflet`, `leaflet.markercluster`, `@vue-leaflet/vue-leaflet`, `dexie`, `pinia`
**Storage**: IndexedDB (via Dexie.js) - Schema update required for `location` field (latitude/longitude/label).
**Testing**: Vitest (Unit/Component tests)
**Target Platform**: Web (Mobile-First Responsive)
**Project Type**: Web Application
**Performance Goals**: Render map < 2s, Cluster 500+ points at >30fps.
**Constraints**: Offline-first (OSM tiles), Privacy (Permissions), Nominatim Rate Limits (1 req/s).
**Scale/Scope**: ~10 New Components/Composables, Schema migration.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

- [x] **I. Narrow and Precise Typing**: All map interactions and storage must use strict types (e.g., `GeoLocation` interface, not `any`).
- [x] **II. Schema-Driven Development**: Location data structure defined in Zod schema first.
- [x] **V. Component & Code Structure**: Map logic extracted to composables (`useLeafletMap`, `useGeocoding`).
- [x] **VI. Component Decoupling**: UI components (Modal) separate from map rendering logic.
- [x] **VII. Lean & Pragmatic Dependencies**: Using `leaflet` (industry standard) but need to confirm bundle impact vs native alternatives (though native maps on web are limited).

## Project Structure

### Documentation (this feature)

```text
specs/005-expense-geo-map/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   └── location.contract.ts
└── tasks.md             # Phase 2 output
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── map/
│   │   ├── LocationPickerModal.vue
│   │   ├── ExpenseMapCluster.vue
│   │   └── MapMarker.vue
├── composables/
│   ├── map/
│   │   ├── useLeafletMap.ts
│   │   └── useGeocoding.ts
├── stores/
│   └── expenses.ts      # Update for location
├── types/
│   └── location.ts
└── schemas/
    └── expense.schema.ts # Update Zod schema
```

**Structure Decision**: Integrated into existing modular Vue structure, grouping map-specific components and composables.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --------- | ---------- | ------------------------------------ |
| N/A       |            |                                      |
