import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { describe, expect, it } from 'vitest'
import { ExpenseDatabase } from '@/db/dexie'
import { writeLegacyStorage } from '@/db/migrations/legacyStorageReader'

const now = '2026-12-29T17:00:00.000Z'

describe('Dexie v4 -> v5 migration', () => {
  it('preserves expenses, places, rates, tombstones and migrates settings', async () => {
    await Dexie.delete('ExpenseDatabase')
    writeLegacyStorage('isFirstRun', 'false')
    writeLegacyStorage('defaultCurrency', 'EUR')
    writeLegacyStorage('lastKnownLocation', JSON.stringify({ latitude: 6.13, longitude: 1.22 }))

    const v4 = new Dexie('ExpenseDatabase')
    v4.version(4).stores({
      expenses: '&id, occurred_on, deleted_at, category',
      places: '&id',
      rates: '&[currency+date], currency, date'
    })
    await v4.open()
    const expense = {
      id: '11111111-1111-4111-8111-111111111111',
      version: 1,
      created_at: now,
      updated_at: now,
      deleted_at: null,
      occurred_on: '2026-01-15',
      amount_original: 1500,
      currency: 'XOF',
      category: 'Food',
      category_source: 'manual',
      place_id: null,
      place_label_override: null,
      location: null,
      note: null
    }
    const tombstone = {
      ...expense,
      id: '22222222-2222-4222-8222-222222222222',
      deleted_at: now,
      version: 2
    }
    const place = {
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Home',
      lat: 6.13,
      lng: 1.22,
      radius_m: 50,
      updated_at: now,
      deleted_at: null
    }
    const rate = {
      currency: 'EUR',
      date: '2026-01-15',
      rate_micro: 655957000,
      updated_at: now
    }
    await v4.table('expenses').add(expense)
    await v4.table('expenses').add(tombstone)
    await v4.table('places').add(place)
    await v4.table('rates').add(rate)
    v4.close()

    const v5 = new ExpenseDatabase()
    await v5.open()
    expect(await v5.expenses.get(expense.id)).toMatchObject(expense)
    expect(await v5.expenses.get(tombstone.id)).toMatchObject({ deleted_at: now })
    expect(await v5.places.get(place.id)).toMatchObject(place)
    expect(await v5.rates.toArray()).toEqual([rate])
    expect(await v5.settings.get('isFirstRun')).toEqual({ key: 'isFirstRun', value: 'false' })
    expect(await v5.settings.get('defaultCurrency')).toEqual({
      key: 'defaultCurrency',
      value: 'EUR'
    })
    expect(await v5.settings.get('lastKnownLocation')).toEqual({
      key: 'lastKnownLocation',
      value: JSON.stringify({ latitude: 6.13, longitude: 1.22 })
    })
    expect(v5.tables.map((t) => t.name)).toEqual(
      expect.arrayContaining(['outbox', 'conflicts', 'device', 'sync_meta', 'settings'])
    )
    v5.close()
  })
})
