export interface ClusterPoint {
  id: string
  lat: number
  lng: number
}
export interface PlaceCluster {
  ids: string[]
  center: { lat: number; lng: number }
  count: number
}

export function haversineMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371000
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export function clusterPoints(points: ClusterPoint[], radiusM = 50): PlaceCluster[] {
  const remaining = [...points]
  const clusters: PlaceCluster[] = []
  while (remaining.length > 0) {
    const seed = remaining.shift()!
    const group = [seed]
    for (let i = remaining.length - 1; i >= 0; i--) {
      if (haversineMeters(seed, remaining[i]) <= radiusM) {
        group.push(...remaining.splice(i, 1))
      }
    }
    const center = group.reduce(
      (acc, p) => ({ lat: acc.lat + p.lat / group.length, lng: acc.lng + p.lng / group.length }),
      { lat: 0, lng: 0 }
    )
    clusters.push({ ids: group.map((p) => p.id), center, count: group.length })
  }
  return clusters
}
