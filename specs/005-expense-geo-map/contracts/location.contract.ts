export interface GeoLocation {
  latitude: number
  longitude: number
  label?: string
}

export interface NominatimResponse {
  place_id: number
  licence: string
  osm_type: string
  osm_id: number
  lat: string
  lon: string
  display_name: string
  address: {
    road?: string
    suburb?: string
    city?: string
    state?: string
    postcode?: string
    country?: string
    country_code?: string
  }
  boundingbox: string[]
}

export interface GeocodingResult {
  latitude: number
  longitude: number
  displayName: string // Formatted address
}
