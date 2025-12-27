# Quickstart: Expense Geo-Map

## Prerequisites

- Ensure `leaflet` and `leaflet.markercluster` are installed.
  ```bash
  npm install leaflet leaflet.markercluster @vue-leaflet/vue-leaflet
  npm install -D @types/leaflet @types/leaflet.markercluster
  ```

## Feature Access

1.  **Add Expense**: Open the "Add Expense" form. Click the `+` button next to the Location field.
2.  **Ledger Map View**: Navigate to the Ledger/Dashboard. Toggle the "Map View" (available in split-screen on Desktop).

## Key Components

- `src/components/map/LocationPickerModal.vue`: The modal used to select a location.
- `src/components/map/ExpenseMapCluster.vue`: The map visualization for the Ledger.

## Troubleshooting

- **No Tiles**: Ensure internet connection is active for OpenStreetMap tiles.
- **Geolocation Failed**: Check browser permissions for location access.
- **Clustering Errors**: Ensure `leaflet.markercluster.css` and `MarkerCluster.Default.css` are imported in the component or main entry point.
