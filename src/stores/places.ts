import { defineStore } from 'pinia'
import { db } from '@/db/dexie'
import type { PlaceV4 } from '@/schemas/expense.v4.schema'
import { createPlaceEvent, updatePlaceEvent } from '@/db/events'

export const usePlacesStore = defineStore('places', () => {
  async function listPlaces(): Promise<PlaceV4[]> {
    const rows = (await db.places.toArray()) as unknown as PlaceV4[]
    return rows.filter((p) => !p.deleted_at)
  }

  async function createPlace(input: {
    name: string
    lat?: number | null
    lng?: number | null
  }): Promise<PlaceV4> {
    const now = new Date().toISOString()
    const place: PlaceV4 = {
      id: crypto.randomUUID(),
      name: input.name,
      lat: input.lat ?? null,
      lng: input.lng ?? null,
      radius_m: 50,
      updated_at: now,
      deleted_at: null
    }
    await createPlaceEvent(place as unknown as Record<string, unknown>)
    return place
  }

  async function renamePlace(id: string, name: string): Promise<PlaceV4> {
    const row = ((await db.places.toArray()) as unknown as PlaceV4[]).find((p) => p.id === id)
    if (!row) throw new Error('Place not found')
    const updated = { ...row, name, updated_at: new Date().toISOString() }
    await updatePlaceEvent(updated as unknown as Record<string, unknown>)
    return updated
  }

  async function deletePlace(id: string): Promise<PlaceV4> {
    const row = ((await db.places.toArray()) as unknown as PlaceV4[]).find((p) => p.id === id)
    if (!row) throw new Error('Place not found')
    const now = new Date().toISOString()
    const updated = { ...row, deleted_at: now, updated_at: now }
    await updatePlaceEvent(updated as unknown as Record<string, unknown>)
    return updated
  }

  return { createPlace, renamePlace, deletePlace, listPlaces }
})
