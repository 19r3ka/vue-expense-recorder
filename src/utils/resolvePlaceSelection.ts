export type PlaceSelection = { place_id: string } | { place_label_override: string }
export function resolvePlaceSelection(
  input: { place_id?: string | null; place_label_override?: string | null } | null | undefined
): PlaceSelection {
  const placeId = input?.place_id?.trim()
  const label = input?.place_label_override?.trim()
  if (placeId && label) throw new Error('Place selection cannot contain both place_id and label')
  if (placeId) return { place_id: placeId }
  if (label) return { place_label_override: label }
  throw new Error('Place selection is empty')
}
