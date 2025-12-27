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
import L from 'leaflet'

// Fix Leaflet marker icon issue
const fixLeafletIcon = () => {
  // @ts-ignore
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
}>()

const emit = defineEmits(['close', 'confirm'])

const { zoom, getInitialCenter } = useLeafletMap()
const { coords } = useGeolocation()
const { search, suggestions, isLoading: isSearching, reverseGeocode } = useGeocoding()

const center = ref<[number, number]>([0, 0])
const markerPosition = ref<[number, number] | null>(null)
const selectedLabel = ref('')
const searchQuery = ref('')
const mapRef = ref<{ leafletObject: L.Map } | null>(null)

const debouncedSearch = useDebounceFn((query: string) => {
  search(query)
}, 1000)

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
      if (props.initialLocation) {
        center.value = [props.initialLocation.latitude, props.initialLocation.longitude]
        markerPosition.value = [props.initialLocation.latitude, props.initialLocation.longitude]
        selectedLabel.value = props.initialLocation.label || ''
        searchQuery.value = props.initialLocation.label || ''
      } else {
        const initial = await getInitialCenter(coords.value)
        center.value = initial
        markerPosition.value = initial
      }

      // Give Leaflet time to render after modal animation
      setTimeout(() => {
        if (mapRef.value?.leafletObject) {
          mapRef.value.leafletObject.invalidateSize()
        }
      }, 400) // Increased delay slightly
    } else {
      // Reset on close
      searchQuery.value = ''
      suggestions.value = []
    }
  }
)

async function handleMapClick(e: L.LeafletMouseEvent) {
  const { lat, lng } = e.latlng
  markerPosition.value = [lat, lng]
  const label = await reverseGeocode(lat, lng)
  selectedLabel.value = label
  searchQuery.value = label
}

function selectSuggestion(suggestion: GeoLocation) {
  center.value = [suggestion.latitude, suggestion.longitude]
  markerPosition.value = [suggestion.latitude, suggestion.longitude]
  selectedLabel.value = suggestion.label || ''
  searchQuery.value = suggestion.label || ''
  suggestions.value = []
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

      <div class="fixed inset-0 z-10 overflow-y-auto">
        <div
          class="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0"
        >
          <TransitionChild
            as="template"
            enter="ease-out duration-300"
            enter-from="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
            enter-to="opacity-100 translate-y-0 sm:scale-100"
            leave="ease-in duration-200"
            leave-from="opacity-100 translate-y-0 sm:scale-100"
            leave-to="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
          >
            <DialogPanel
              class="relative transform overflow-hidden rounded-2xl bg-white dark:bg-slate-900 text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-2xl"
            >
              <div class="px-4 pb-4 pt-5 sm:p-6 sm:pb-4">
                <div class="flex items-center justify-between mb-4">
                  <DialogTitle
                    as="h3"
                    class="text-lg font-semibold leading-6 text-slate-900 dark:text-white"
                  >
                    Select Location
                  </DialogTitle>
                  <button @click="emit('close')" class="text-slate-400 hover:text-slate-500">
                    <X class="h-6 w-6" />
                  </button>
                </div>

                <!-- Search Bar -->
                <div class="relative mb-4">
                  <Search class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    v-model="searchQuery"
                    placeholder="Search for a location..."
                    class="pl-10 h-11"
                  />
                  <div v-if="isSearching" class="absolute right-3 top-1/2 -translate-y-1/2">
                    <Loader2 class="h-4 w-4 animate-spin text-slate-400" />
                  </div>

                  <!-- Suggestions Dropdown -->
                  <div
                    v-if="suggestions.length > 0"
                    class="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg z-50 max-h-60 overflow-y-auto"
                  >
                    <button
                      v-for="suggestion in suggestions"
                      :key="suggestion.latitude + suggestion.longitude"
                      @click="selectSuggestion(suggestion)"
                      class="w-full text-left px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-700 text-sm transition-colors border-b border-slate-100 dark:border-slate-700 last:border-0"
                    >
                      {{ suggestion.label }}
                    </button>
                  </div>
                </div>

                <!-- Map Container -->
                <div
                  class="h-[400px] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 relative z-0"
                >
                  <l-map
                    v-if="isOpen"
                    ref="mapRef"
                    v-model:zoom="zoom"
                    v-model:center="center"
                    :use-global-leaflet="false"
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

                <div
                  v-if="selectedLabel || markerPosition"
                  class="mt-4 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg flex items-start gap-2"
                >
                  <MapPin class="h-4 w-4 text-primary mt-0.5" />
                  <div class="flex flex-col">
                    <span
                      v-if="selectedLabel"
                      class="text-sm text-slate-900 dark:text-white font-medium"
                    >
                      {{ selectedLabel }}
                    </span>
                    <span class="text-xs text-slate-500">
                      {{ markerPosition?.[0].toFixed(6) }}, {{ markerPosition?.[1].toFixed(6) }}
                    </span>
                  </div>
                </div>
              </div>
              <div
                class="bg-slate-50 dark:bg-slate-800/50 px-4 py-3 sm:flex sm:flex-row-reverse sm:px-6 gap-3"
              >
                <Button @click="handleConfirm" class="w-full sm:w-auto" :disabled="!markerPosition">
                  <Check class="h-4 w-4 mr-2" />
                  Confirm Location
                </Button>
                <Button
                  variant="outline"
                  @click="emit('close')"
                  class="w-full sm:w-auto mt-3 sm:mt-0"
                >
                  Cancel
                </Button>
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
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
