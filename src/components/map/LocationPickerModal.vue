<script setup lang="ts">
import { ref, watch } from 'vue'
import { Dialog, DialogPanel, DialogTitle, TransitionChild, TransitionRoot } from '@headlessui/vue'
import { LMap, LTileLayer, LMarker } from '@vue-leaflet/vue-leaflet'
import { Search, MapPin, X, Check, Loader2 } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useLeafletMap } from '@/composables/map/useLeafletMap'
import { useGeocoding } from '@/composables/map/useGeocoding'
import { useGeolocation, useDebounceFn } from '@vueuse/core'
import type { GeoLocation } from '@/types/location'
import PlacePicker from '@/components/map/PlacePicker.vue'
import type { PlaceSelection } from '@/utils/resolvePlaceSelection'
import L from 'leaflet'

// Fix Leaflet marker icon issue
const fixLeafletIcon = () => {
  // @ts-expect-error - Leaflet's internal icon URL field is not in its public types
  delete L.Icon.Default.prototype._getIconUrl
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: new URL('leaflet/dist/images/marker-icon-2x.png', import.meta.url).href,
    iconUrl: new URL('leaflet/dist/images/marker-icon.png', import.meta.url).href,
    shadowUrl: new URL('leaflet/dist/images/marker-shadow.png', import.meta.url).href
  })
}

const props = defineProps<{
  isOpen: boolean
  initialLocation?: GeoLocation | null
  places?: Array<{ id: string; name: string; lat?: number | null; lng?: number | null }>
}>()

const emit = defineEmits(['close', 'confirm'])

const { zoom, getInitialCenter } = useLeafletMap()
const { coords } = useGeolocation()
const { search, suggestions, isLoading: isSearching, setupMessage, reverseGeocode } = useGeocoding()

const center = ref<[number, number]>([0, 0])
const markerPosition = ref<[number, number] | null>(null)
const selectedLabel = ref('')
const searchQuery = ref('')
const mapRef = ref<{ leafletObject: L.Map } | null>(null)
const hasUserInteracted = ref(false)
const hasCenteredOnUser = ref(false)

const isValidCoords = (value?: { latitude?: number; longitude?: number } | null): boolean => {
  const lat = value?.latitude
  const lng = value?.longitude
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  )
}

const centerOnUser = () => {
  if (!isValidCoords(coords.value)) return false
  const lat = coords.value.latitude
  const lng = coords.value.longitude
  center.value = [lat, lng]
  markerPosition.value = [lat, lng]
  hasCenteredOnUser.value = true
  return true
}

const debouncedSearch = useDebounceFn((query: string) => {
  search(query)
}, 1000)

// Geolocation often resolves after the modal opens; center once when it arrives
// unless the user already has an initial location or has interacted with the map.
watch(coords, () => {
  if (!props.isOpen || props.initialLocation || hasUserInteracted.value) return
  centerOnUser()
})

watch(searchQuery, (newQuery) => {
  if (newQuery.length >= 3) {
    debouncedSearch(newQuery)
  } else {
    suggestions.value = []
  }
})

watch(
  () => props.isOpen,
  async (isOpen) => {
    if (isOpen) {
      fixLeafletIcon()
      hasUserInteracted.value = false
      hasCenteredOnUser.value = false
      if (props.initialLocation) {
        center.value = [props.initialLocation.latitude, props.initialLocation.longitude]
        markerPosition.value = [props.initialLocation.latitude, props.initialLocation.longitude]
        selectedLabel.value = props.initialLocation.label || ''
        searchQuery.value = props.initialLocation.label || ''
      } else if (!centerOnUser()) {
        const initial = await getInitialCenter(coords.value)
        if (props.isOpen && !hasUserInteracted.value && !hasCenteredOnUser.value) {
          center.value = initial
          markerPosition.value = initial
        }
      }

      // Give Leaflet time to render after modal animation/layout
      setTimeout(() => {
        if (mapRef.value?.leafletObject) {
          mapRef.value.leafletObject.invalidateSize()
        }
      }, 400)
    } else {
      // Reset on close
      searchQuery.value = ''
      suggestions.value = []
    }
  }
)

async function handleMapClick(e: L.LeafletMouseEvent) {
  hasUserInteracted.value = true
  const { lat, lng } = e.latlng
  markerPosition.value = [lat, lng]
  const label = await reverseGeocode(lat, lng)
  selectedLabel.value = label
  searchQuery.value = label
}

function selectSuggestion(suggestion: GeoLocation) {
  hasUserInteracted.value = true
  center.value = [suggestion.latitude, suggestion.longitude]
  markerPosition.value = [suggestion.latitude, suggestion.longitude]
  selectedLabel.value = suggestion.label || ''
  searchQuery.value = suggestion.label || ''
  suggestions.value = []
}

function recenterOnUser() {
  hasUserInteracted.value = false
  if (!centerOnUser()) return
  setTimeout(() => mapRef.value?.leafletObject?.invalidateSize(), 50)
}

function handlePlacePick(selection: PlaceSelection) {
  if ('place_label_override' in selection) {
    selectedLabel.value = selection.place_label_override
    searchQuery.value = selection.place_label_override
  } else {
    const place = props.places?.find((p) => p.id === selection.place_id)
    if (place && typeof place.lat === 'number' && typeof place.lng === 'number') {
      center.value = [place.lat, place.lng]
      markerPosition.value = [place.lat, place.lng]
      selectedLabel.value = place.name
      searchQuery.value = place.name
    }
  }
}

function handleConfirm() {
  if (markerPosition.value) {
    emit('confirm', {
      latitude: markerPosition.value[0],
      longitude: markerPosition.value[1],
      label: selectedLabel.value
    })
  }
  emit('close')
}
</script>

<template>
  <TransitionRoot as="template" :show="isOpen">
    <Dialog as="div" class="relative z-[100]" @close="emit('close')">
      <TransitionChild
        as="template"
        enter="ease-out duration-300"
        enter-from="opacity-0"
        enter-to="opacity-100"
        leave="ease-in duration-200"
        leave-from="opacity-100"
        leave-to="opacity-0"
      >
        <div class="fixed inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity" />
      </TransitionChild>

      <div class="fixed inset-0 z-10 h-full w-full overflow-hidden">
        <TransitionChild
          as="template"
          enter="ease-out duration-300"
          enter-from="opacity-0"
          enter-to="opacity-100"
          leave="ease-in duration-200"
          leave-from="opacity-100"
          leave-to="opacity-0"
        >
          <DialogPanel
            class="relative h-[100dvh] w-screen max-w-none overflow-hidden bg-slate-950 text-white shadow-xl"
          >
            <DialogTitle as="h3" class="sr-only">Select Location</DialogTitle>

            <!-- Full-screen map -->
            <div class="absolute inset-0 z-0">
              <l-map
                v-if="isOpen"
                ref="mapRef"
                class="h-full w-full"
                v-model:zoom="zoom"
                v-model:center="center"
                :options="{ maxZoom: 19 }"
                @click="handleMapClick"
              >
                <l-tile-layer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  layer-type="base"
                  name="OpenStreetMap"
                  :max-zoom="19"
                  @tileerror="() => console.warn('Offline: Map tiles could not be loaded.')"
                />
                <l-marker v-if="markerPosition" :lat-lng="markerPosition" />
              </l-map>
            </div>

            <!-- Top overlay: close + search -->
            <div
              class="pointer-events-none absolute inset-x-0 top-0 z-20 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]"
            >
              <div class="pointer-events-auto flex items-start gap-2">
                <button
                  type="button"
                  aria-label="Close map"
                  @click="emit('close')"
                  class="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/90 text-slate-200 shadow-lg backdrop-blur hover:bg-slate-800"
                >
                  <X class="h-5 w-5" />
                </button>
                <div class="relative flex-grow">
                  <Search class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    v-model="searchQuery"
                    placeholder="Search for a location..."
                    class="pl-10 h-11 bg-slate-950/90 border-slate-700 text-white placeholder:text-slate-400 shadow-lg backdrop-blur"
                  />
                  <div v-if="isSearching" class="absolute right-3 top-1/2 -translate-y-1/2">
                    <Loader2 class="h-4 w-4 animate-spin text-slate-400" />
                  </div>

                  <p
                    v-if="setupMessage"
                    class="geocode-setup-message absolute left-0 right-0 top-full z-50 mt-1 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-left text-sm text-amber-200 shadow-2xl"
                  >
                    {{ setupMessage }}
                  </p>

                  <div
                    v-if="suggestions.length > 0"
                    class="absolute top-full left-0 right-0 z-50 mt-1 max-h-60 overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 shadow-2xl"
                  >
                    <button
                      v-for="suggestion in suggestions"
                      :key="suggestion.latitude + suggestion.longitude"
                      type="button"
                      @click="selectSuggestion(suggestion)"
                      class="w-full border-b border-slate-800 px-4 py-2.5 text-left text-sm text-slate-100 transition-colors last:border-0 hover:bg-slate-800"
                    >
                      {{ suggestion.label }}
                    </button>
                  </div>
                </div>
              </div>
              <div v-if="props.places?.length" class="pointer-events-auto mt-2">
                <PlacePicker :places="props.places" @update:model-value="handlePlacePick" />
              </div>
            </div>

            <!-- Bottom overlay: selection + actions -->
            <div
              class="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            >
              <div
                class="pointer-events-auto space-y-3 rounded-2xl border border-slate-800 bg-slate-950/90 p-4 shadow-2xl backdrop-blur"
              >
                <div class="flex items-start gap-3">
                  <MapPin class="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div class="min-w-0 flex-grow">
                    <span
                      v-if="selectedLabel"
                      class="block truncate text-sm font-medium text-white"
                    >
                      {{ selectedLabel }}
                    </span>
                    <span v-if="markerPosition" class="block text-xs tabular-nums text-slate-400">
                      {{ markerPosition[0].toFixed(6) }}, {{ markerPosition[1].toFixed(6) }}
                    </span>
                    <span v-if="!selectedLabel && !markerPosition" class="text-xs text-slate-400">
                      Tap the map or search to choose a location
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    class="shrink-0 border-slate-700 bg-slate-900 text-slate-200"
                    :disabled="!isValidCoords(coords)"
                    @click="recenterOnUser"
                  >
                    My location
                  </Button>
                </div>
                <div class="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    class="h-11 flex-1 border-slate-700 bg-slate-900 text-slate-200"
                    @click="emit('close')"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    class="h-11 flex-[2]"
                    :disabled="!markerPosition"
                    @click="handleConfirm"
                  >
                    <Check class="h-4 w-4 mr-2" />
                    Confirm Location
                  </Button>
                </div>
              </div>
            </div>
          </DialogPanel>
        </TransitionChild>
      </div>
    </Dialog>
  </TransitionRoot>
</template>

<style scoped>
/* Ensure Leaflet controls are above components but below modal overrides if any */
:deep(.leaflet-control-container) {
  z-index: 10;
}
</style>
