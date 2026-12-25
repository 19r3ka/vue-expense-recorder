import { setActivePinia, createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const rows = vi.hoisted(() => ({ data: [] as Array<Record<string, unknown>> }))
vi.mock('@/db/dexie', () => ({
  db: {
    places: {
      toArray: vi.fn(async () => [...rows.data]),
      add: vi.fn(async (p: Record<string, unknown>) => {
        rows.data.push(p)
      }),
      put: vi.fn(async (p: Record<string, unknown>) => {
        const i = rows.data.findIndex((r) => r.id === p.id)
        rows.data[i] = p
      })
    }
  }
}))
import { usePlacesStore } from '@/stores/places'

describe('places store', () => {
  beforeEach(() => {
    rows.data = []
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })
  it('creates, renames, deletes and excludes tombstones', async () => {
    const store = usePlacesStore()
    const p = await store.createPlace({ name: 'Home', lat: 6.1, lng: 1.2 })
    expect((await store.listPlaces()).map((x) => x.name)).toEqual(['Home'])
    await store.renamePlace(p.id, 'Work')
    expect((await store.listPlaces())[0].name).toBe('Work')
    await store.deletePlace(p.id)
    expect(await store.listPlaces()).toHaveLength(0)
    expect(rows.data[0].deleted_at).toBeTruthy()
  })
})
