export interface GeoLocation {
  /** Latitude in decimal degrees */
  latitude: number
  /** Longitude in decimal degrees */
  longitude: number
  /**
   * Human-readable address string derived from reverse geocoding.
   * Cached at the time of creation/update.
   */
  label?: string
}
