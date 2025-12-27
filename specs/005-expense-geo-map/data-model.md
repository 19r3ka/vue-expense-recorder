# Data Model: Expense Geo-Map

## Entities

### GeoLocation (Value Object)

Embedded within the `Expense` entity.

```typescript
interface GeoLocation {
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
```

### Expense (Updated)

Existing entity updated with `location`.

```typescript
interface Expense {
  id: string
  // ... existing fields ...
  location?: GeoLocation
}
```

## Validation (Zod)

```typescript
export const GeoLocationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  label: z.string().optional()
})

export const ExpenseSchema = z.object({
  // ... existing fields ...
  location: GeoLocationSchema.optional()
})
```

## Storage (Dexie)

- **Table**: `expenses`
- **Index**: No specific geospatial index supported natively by Dexie/IndexedDB easily without plugins, but filtering will likely happen in memory after loading expenses for the visible range or month.
- **Note**: For high volume, we might need a bounding box filter, but for personal expense tracking (thousands of records), loading all for the current month/year is feasible.
