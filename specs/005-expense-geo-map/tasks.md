# Tasks: Expense Geo-Map Visualization

**Input**: Design documents from `specs/005-expense-geo-map/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Vitest unit/component tests are included for verification.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [x] T001 Install `leaflet`, `leaflet.markercluster`, and `@vue-leaflet/vue-leaflet` dependencies
- [x] T002 Install `-D @types/leaflet`, `@types/leaflet.markercluster`
- [x] T003 [P] Move `leaflet` from `devDependencies` to `dependencies` in `package.json`
- [x] T004 Create directory structure: `src/components/map/`, `src/composables/map/`, `src/types/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T005 Create `GeoLocation` interface in `src/types/location.ts` per `data-model.md`
- [x] T006 Update `src/schemas/expense.schema.ts` to include `GeoLocationSchema` and update `ExpenseSchema`
- [x] T007 Update `src/db/dexie.ts` to reflect the updated `Expense` entity with optional `location`
- [x] T008 [P] Implement `Result` based error handling for geocoding in `src/utils/result.ts` (if needed)

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Add Expense with Location (Priority: P1) 🎯 MVP

**Goal**: Allow users to pinpoint a location on a map via a modal when adding an expense.

**Independent Test**: Open Add Expense form, click plus button, see map modal, click to set marker, confirm, see coordinates in form.

### Implementation for User Story 1

- [x] T009 [P] [US1] Implement `useLeafletMap.ts` composable in `src/composables/map/useLeafletMap.ts` for map initialization
- [x] T010 [US1] Create `LocationPickerModal.vue` in `src/components/map/LocationPickerModal.vue`
- [x] T011 [US1] Add "plus" button and location display field to `src/components/ExpenseFormNew.vue`
- [x] T012 [US1] Integrate `LocationPickerModal` into `src/components/ExpenseFormNew.vue`
- [x] T013 [US1] Ensure `src/stores/expenses.ts` handles saving the `location` field correctly
- [x] T014 [US1] Add Vitest test for location persistence in `tests/unit/stores/expenses.spec.ts`

**Checkpoint**: User Story 1 (MVP) is functional. Users can save expenses with coordinates.

---

## Phase 4: User Story 2 - Search Location by Address (Priority: P2)

**Goal**: Enable address/place search with autocomplete suggestions in the map modal.

**Independent Test**: Open map modal, type address in search bar, select suggestion, map centers on suggestion.

### Implementation for User Story 2

- [x] T015 [P] [US2] Implement `useGeocoding.ts` composable in `src/composables/map/useGeocoding.ts` using Nominatim API
- [x] T016 [US2] Add debounce logic (1000ms) to geocoding search in `useGeocoding.ts`
- [x] T017 [US2] Add search input and suggestion list to `src/components/map/LocationPickerModal.vue`
- [x] T018 [US2] Implement selection logic in `LocationPickerModal.vue` to re-center map and update marker
- [x] T019 [US2] Implement reverse geocoding to auto-fill address label when clicking map in `LocationPickerModal.vue`

**Checkpoint**: User Story 2 is functional. Users can search for locations by name.

---

## Phase 5: User Story 3 - View Expense Clusters (Priority: P3)

**Goal**: Visualize all expenses on a map in the Ledger view using clustering.

**Independent Test**: Navigate to Ledger, toggle Map View, see clusters, click cluster to zoom in, see individual pins.

### Implementation for User Story 3

- [x] T020 [US3] Create `ExpenseMapCluster.vue` component in `src/components/map/ExpenseMapCluster.vue`
- [x] T021 [US3] Implement `customIconCreateFunction` in `ExpenseMapCluster.vue` to style clusters by dominant category color
- [x] T022 [US3] Create `MapMarker.vue` component for individual expense pins in `src/components/map/MapMarker.vue`
- [x] T023 [US3] Update `src/views/DashboardView.vue` (or Ledger view) to include a split-screen layout for List + Map
- [x] T024 [US3] Add responsive toggle for Map View in mobile view in `src/views/DashboardView.vue`
- [x] T025 [US3] Ensure map markers link back to expense details/selection in `src/components/map/ExpenseMapCluster.vue`

**Checkpoint**: User Story 3 is functional. Geographic spending patterns are visible.

---

## Phase 6: User Story 4 - Read-Only Location Detail (Priority: P4)

**Goal**: Display a static/read-only map in the expense detail view.

**Independent Test**: Open an existing expense with location, see the map centered on that location.

### Implementation for User Story 4

- [x] T026 [US4] Update `src/components/ledger/LedgerEntry.vue` (or specific detail component) to show a small read-only map
- [x] T027 [US4] Ensure the map is non-interactive (static) as per requirements in `src/components/ledger/LedgerEntry.vue`

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Final refinements and quality assurance.

- [x] T028 [P] Import Leaflet and MarkerCluster CSS in `src/main.ts` or relevant components
- [x] T029 Implement "Last Used Location" fallback logic for map initialization in `useLeafletMap.ts`
- [x] T030 Add "Offline" placeholder/handling for map tile failures
- [x] T031 Final bundle size audit and performance check:
  - [x] Validate SC-001: Map renders tiles < 2s on 4G
  - [x] Validate SC-002: Search suggestions < 2s
  - [x] Validate SC-003: Clustering 500+ markers @ 30fps
  - [x] Validate SC-004: Current Location selection < 1s
- [x] T032 [P] Update `README.md` or `quickstart.md` with any specific deployment notes (e.g., Nominatim usage policy)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Must be completed first to provide dependencies.
- **Foundational (Phase 2)**: Depends on Phase 1. Blocks all UI work.
- **US1 (Phase 3)**: Depends on Phase 2. Essential for data capture.
- **US2 (Phase 4)**: Depends on US1 (requires the modal).
- **US3 (Phase 5)**: Depends on US1 (requires data with coordinates).
- **US4 (Phase 6)**: Depends on US1.
- **Polish (Phase 7)**: Final pass after all stories.

### Parallel Opportunities

- T003, T004 (Setup)
- T008 (Foundation)
- T009 (US1 Composable) and T011 (UI modification)
- T015 (US2 Composable) can start while US1 UI is being built.
- T028 (CSS imports) can be done anytime after Phase 1.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Setup and Foundational phases.
2. Complete US1 to allow capturing location data.
3. Verify coordinates are being saved in IndexedDB via DevTools.

### Incremental Delivery

1. Foundation + US1 -> Basic location tagging.
2. US2 -> Easier location entry via search.
3. US3 -> Full visualization of history.
4. US4 -> Detailed view enhancement.

---

## Notes

- Using Leaflet as per specific requirement to use `leaflet.markercluster`.
- Nominatim API usage MUST include a proper User-Agent and respect the 1 req/s rate limit.
- Clustering logic uses dominant category color as requested in `/speckit.plan`.
- Ensure Leaflet icons are correctly resolved in the Vite build.
