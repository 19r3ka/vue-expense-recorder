import { describe, expect, it } from 'vitest'
import { clusterPoints, haversineMeters } from '@/utils/clusterPlaces'
import fixture from '../../fixtures/places-20.json'

describe('clusterPoints', () => {
  it('clusters the 20-point fixture into two groups with expected centers', () => {
    const clusters = clusterPoints(fixture.points, 50)
    expect(clusters).toHaveLength(2)
    expect(clusters.map((c) => c.count).sort()).toEqual([10, 10])
    const lome = clusters.find((c) => c.ids[0].startsWith('lome'))!
    expect(lome.center.lat).toBeCloseTo(6.13009, 4)
    expect(lome.center.lng).toBeCloseTo(1.22009, 4)
  })
  it('respects 49.9m and 50.1m boundaries', () => {
    const base = { lat: 0, lng: 0 }
    const dLat = (m: number) => m / 111194.9266
    const near = { id: 'near', lat: dLat(49.9), lng: 0 }
    const far = { id: 'far', lat: dLat(50.1), lng: 0 }
    expect(Math.abs(haversineMeters(base, near) - 49.9)).toBeLessThan(0.1)
    expect(clusterPoints([{ id: 'a', ...base }, near], 50)).toHaveLength(1)
    expect(clusterPoints([{ id: 'a', ...base }, far], 50)).toHaveLength(2)
  })
})
