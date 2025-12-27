# Feature Specification: Expense Geo-Map Visualization

**Feature Branch**: `005-expense-geo-map`
**Created**: 2025-12-26
**Status**: Draft
**Input**: User description: "When adding a new expense, the user should be able to pinpoint the location of that expense on a minimap. When adding a new expense, the user should see their current location on the map by default and they can change it if they want by interacting with the map. when interacting with the map, the user should have a address search bar to quickly tap the name of a location, get suggestions. Upon click on a suggestion, the map should travel to that location which should be the center of the map. when viewing an expense, the user should see the location where the expense occurred on the map but not be able to move or change it. when viewing the ledger or history, etc., the user should be see clusters of expense locations in a same area depending on the view area (zoom) selected. That cluster should drill down (depending on zoom level) to individual expense when the user zooms in or clicks on a specific expense. The inverse is also true. when zooming out enough will aggregate individual expenses into clusters."

## Clarifications

### Session 2025-12-26

- Q: How should the map be integrated into the Add/Edit Expense form? → A: The user can enter geodata or an address in the location field. A plus button triggers the map, displaying a modal for geocoding and address lookup.
- Q: How should the user access the "Map View" of the ledger? → A: Split Screen - On larger screens, list and map are visible simultaneously; on mobile, it toggles.
- Q: What visual style should be used for expense clustering? → A: Standard Leaflet Cluster - Markers aggregate into colored circles with counts; clicking zooms in.
- Q: If geolocation fails/is denied, where should the map initialize? → A: Last Used Location - Initialize the map at the coordinates of the most recently saved expense.
- Q: What visual style should be used for individual expense markers on the map? → A: Standard Pins - Classic map markers/pins indicating the exact spot.

## User Scenarios & Testing

### User Story 1 - Add Expense with Location (Priority: P1)

As a user tracking expenses on the go, I want to easily tag the location of a new expense, so I can remember where I spent the money.

**Why this priority**: Core functionality requested; enables data capture for subsequent visualization.

**Independent Test**: Can be tested by opening the Add Expense form, clicking the location plus button, verifying map modal opens at current location, and saving the expense.

**Acceptance Scenarios**:

1.  **Given** the user is on the "Add Expense" screen, **When** they click the "plus" button next to the location field, **Then** a map modal appears centered on the user's current device location (if permissions granted).
2.  **Given** the map modal is open, **When** the user pans and taps/clicks a specific point, **Then** a marker is placed at that location.
3.  **Given** a location is selected in the modal, **When** the user confirms the selection, **Then** the coordinates (and address if resolved) are populated back into the form field.

---

### User Story 2 - Search Location by Address (Priority: P2)

As a user adding an expense later, I want to search for the location by name or address, so I can quickly pinpoint the spot without manually panning the map from my current location.

**Why this priority**: Enhances usability significantly for non-real-time entry.

**Independent Test**: Can be tested by using the search bar in the map modal and verifying the map moves to the selected result.

**Acceptance Scenarios**:

1.  **Given** the map modal is visible, **When** the user types "Central Park" into the search bar, **Then** a list of location suggestions appears.
2.  **Given** a suggestion list, **When** the user selects "Central Park, NY", **Then** the map re-centers on that location and places the marker there.

---

### User Story 3 - View Expense Clusters (Priority: P3)

As a user reviewing my spending history, I want to see a map populated with my expenses, grouped by area, so I can identify geographic spending habits.

**Why this priority**: Provides the "visual insight" value of the collected data.

**Independent Test**: Can be tested by navigating to the Ledger/Map view with pre-existing data and observing cluster markers.

**Acceptance Scenarios**:

1.  **Given** a Ledger view with a "Map" mode active, **When** the user views a region with multiple nearby expenses, **Then** they see a "cluster" marker indicating the count of expenses in that area.
2.  **Given** a cluster marker, **When** the user clicks it or zooms in, **Then** the cluster breaks apart into smaller clusters or individual expense markers (drill down).
3.  **Given** individual markers are visible, **When** the user zooms out, **Then** they aggregate back into cluster markers.

---

### User Story 4 - Read-Only Location Detail (Priority: P4)

As a user looking at a specific past expense, I want to see exactly where it happened on a map, so I have full context.

**Why this priority**: completes the data lifecycle (View).

**Independent Test**: Can be tested by opening an existing expense detail view.

**Acceptance Scenarios**:

1.  **Given** an existing expense with a location, **When** the user views the expense details, **Then** a static (non-editable) map is shown centered on the recorded location with a marker.

### Edge Cases

- **Permission Denied**: If user denies location access, map MUST default to the location of the most recently saved expense. If no history exists, fallback to a default city or "World View".
- **Offline Mode**: Map tiles/search might fail offline. System should handle gracefully (e.g., show "Offline" placeholder or cached tiles if available, allow saving without precise location or retry later).
- **No Search Results**: Search bar handles "no results found" gracefully.

## Requirements

### Functional Requirements

- **FR-001**: The "Add/Edit Expense" form MUST include a location field with a "plus" button to trigger the map interaction.
- **FR-002**: The map interaction MUST occur within a modal overlay.
- **FR-003**: The map MUST attempt to initialize at the user's current geographic location when opened.
- **FR-004**: The map MUST allow manual interaction (pan, zoom, click) to set a coordinate marker.
- **FR-005**: The map modal MUST provide an address/place search input that offers autocomplete suggestions.
- **FR-006**: Selecting a search suggestion MUST center the map on the result and set the marker.
- **FR-007**: The system MUST store latitude and longitude (and optionally the resolved label string) with the expense record.
- **FR-008**: The "Expense Detail" view MUST display a read-only map centered on the expense's location if one exists.
- **FR-009**: The Ledger/History module MUST provide a "Map View" that adapts to screen size (Split-screen for large, Toggle/Tab for mobile).
- **FR-010**: The Map View MUST utilize clustering logic (similar to Leaflet MarkerCluster) to group nearby expense markers into aggregate circles with counts.
- **FR-011**: Individual expenses MUST be represented by standard map pins/markers when not clustered.
- **FR-012**: Clicking a cluster MUST zoom the map to disperse the cluster; clicking a single marker MUST trigger an expense preview/selection.

### Key Entities

- **GeoLocation**:
  - `latitude` (number)
  - `longitude` (number)
  - `label` (string, optional) - Human readable name/address of the point.
- **Expense**:
  - Now includes an optional `location` field of type `GeoLocation`.

## Success Criteria

### Measurable Outcomes

- **SC-001**: Map component loads and renders tiles within 2 seconds on a standard 4G connection.
- **SC-002**: Location search returns suggestions within 2 seconds of stopping typing.
- **SC-003**: Map View can render clustering for at least 500 expense points without UI freezing (maintain >30fps interaction).
- **SC-004**: User can set a location using the "Current Location" default in under 1 second (zero clicks if accurate).

## Assumptions

- A free or open-source map tile provider (e.g., OpenStreetMap) will be used.
- A free or open-source geocoding API (e.g., Nominatim) will be used for address search, respecting usage policies.
- Browser Geolocation API will be used for current location.
- Data persistence (IndexedDB) supports querying or loading all expenses to populate the map layer.
