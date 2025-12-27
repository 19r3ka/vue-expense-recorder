# Research: Expense Geo-Map Visualization

**Feature**: `005-expense-geo-map`
**Date**: 2025-12-26

## Decisions

### 1. Map Library: Leaflet + Vue Leaflet

- **Decision**: Use `leaflet` and `@vue-leaflet/vue-leaflet`.
- **Rationale**: Explicitly requested in the spec. Existing project has `ol` (OpenLayers), but the requirement is specific to Leaflet and `leaflet.markercluster`.
- **Action**: Move `leaflet` from `devDependencies` to `dependencies`. Add `@types/leaflet`.

### 2. Clustering: Leaflet.markercluster

- **Decision**: Use `leaflet.markercluster` via a Vue wrapper or direct integration if wrapper is insufficient for custom icons.
- **Rationale**: Spec requirement.
- **Implementation**:
  - Install `leaflet.markercluster` and `@types/leaflet.markercluster`.
  - Use `customIconCreateFunction` option to generate the cluster icon.
  - _Algorithm_:
    1.  Get all child markers of the cluster.
    2.  Extract the `category` from each marker's data.
    3.  Count occurrences of each category.
    4.  Find the category with the highest count.
    5.  Use that category's color for the cluster icon background.

### 3. Geocoding: Nominatim (OpenStreetMap)

- **Decision**: Use Nominatim API for reverse geocoding.
- **Rationale**: Free, no API key required for low volume.
- **Constraints**:
  - **Rate Limit**: Max 1 request per second.
  - **User Agent**: Must send a valid User-Agent header (browser does this, but maybe app name specific).
- **Implementation**:
  - Implement a `debounce` mechanism (e.g., 1000ms) on the map "move end" or "click" event before calling the API.
  - Cache results in a simple LRU cache or just in memory for the session to avoid re-fetching same coords.

### 4. Data Storage: Dexie.js

- **Decision**: Add `location` field to `Expense` schema.
- **Schema**:
  ```typescript
  interface GeoLocation {
    latitude: number
    longitude: number
    label?: string // Derived/Cached address
  }
  ```
- **Migration**: No strict migration needed for IndexedDB if adding optional field, but good to be aware.

## Unknowns Resolved

- **Dominant Color**: Solved via `customIconCreateFunction` iterating over child markers.
- **Dependencies**: Need to install `leaflet.markercluster`.
