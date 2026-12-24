<script setup lang="ts">
import { onMounted, onUnmounted, watch } from 'vue'
import L from 'leaflet'
import 'leaflet.markercluster'
import type { Expense } from '@/schemas/expense.schema'
import { format } from 'date-fns'
import { useI18n } from 'vue-i18n'
import { getCategoryLabel } from '@/utils/categoryLabel'

const props = defineProps<{
  expenses: Expense[]
  map: L.Map | null
}>()

const { t } = useI18n()

let clusterGroup: L.MarkerClusterGroup | null = null

const categoryColors: Record<string, string> = {
  Clothing: '#ec4899',
  Entertainment: '#8b5cf6',
  Food: '#f97316',
  GiftDonation: '#10b981',
  HealthPersonalCare: '#ef4444',
  HouseholdSupply: '#6366f1',
  Housing: '#14b8a6',
  Personal: '#f43f5e',
  Transportation: '#3b82f6',
  Utilities: '#facc15',
  Other: '#94a3b8'
}

const fixLeafletIcon = () => {
  // @ts-expect-error - Leaflet's internal icon URL field is not in its public types
  delete L.Icon.Default.prototype._getIconUrl
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: new URL('leaflet/dist/images/marker-icon-2x.png', import.meta.url).href,
    iconUrl: new URL('leaflet/dist/images/marker-icon.png', import.meta.url).href,
    shadowUrl: new URL('leaflet/dist/images/marker-shadow.png', import.meta.url).href
  })
}

const updateMarkers = () => {
  if (!clusterGroup || !props.map) return

  clusterGroup.clearLayers()
  fixLeafletIcon()

  const markers: L.Marker[] = []
  props.expenses.forEach((expense) => {
    if (!expense.location) return
    const { latitude, longitude } = expense.location
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return

    const marker = L.marker([latitude, longitude], {
      // @ts-expect-error - custom marker option consumed by the cluster icon renderer
      category: expense.category
    })

    const popupContent = `
      <div class="p-1 min-w-[150px] font-sans">
        <h4 class="font-bold text-slate-900 border-b border-slate-100 pb-1 mb-2">
          ${expense.description}
        </h4>
        <div class="space-y-1.5 text-xs text-slate-600">
          <div><span class="font-semibold">Category:</span> ${getCategoryLabel(expense.category, t)}</div>
          <div><span class="font-semibold">Date:</span> ${format(new Date(expense.date), 'MMM dd, yyyy')}</div>
          <div class="mt-2 text-sm font-bold text-blue-600">
            ${expense.amount} ${expense.currency}
          </div>
        </div>
      </div>
    `
    marker.bindPopup(popupContent)
    markers.push(marker)
  })
  clusterGroup.addLayers(markers)
}

onMounted(() => {
  if (typeof L.markerClusterGroup !== 'function') {
    console.warn('Leaflet MarkerCluster is not loaded correctly.')
    return
  }

  clusterGroup = L.markerClusterGroup({
    iconCreateFunction: (cluster) => {
      const markers = cluster.getAllChildMarkers()
      const categories: Record<string, number> = {}

      markers.forEach((m: L.Marker) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const cat = (m.options as any).category || 'Other'
        categories[cat] = (categories[cat] || 0) + 1
      })

      let dominant = 'Other'
      let max = 0
      for (const [cat, count] of Object.entries(categories)) {
        if (count > max) {
          max = count
          dominant = cat
        }
      }

      const color = categoryColors[dominant] || categoryColors.Other
      const count = cluster.getChildCount()

      return L.divIcon({
        html: `<div style="background-color: ${color}; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3); font-weight: bold; font-family: sans-serif;">${count}</div>`,
        className: 'custom-cluster-icon',
        iconSize: L.point(36, 36)
      })
    },
    // Standard cluster options
    showCoverageOnHover: false,
    zoomToBoundsOnClick: true,
    spiderfyOnMaxZoom: true
  })

  if (props.map && clusterGroup) {
    try {
      clusterGroup.addTo(props.map)
      updateMarkers()
    } catch (err) {
      console.error('Failed to add cluster group to map:', err)
    }
  }
})

onUnmounted(() => {
  if (clusterGroup && props.map) {
    props.map.removeLayer(clusterGroup)
  }
})

watch(
  () => props.map,
  (newMap) => {
    if (newMap && clusterGroup) {
      clusterGroup.addTo(newMap)
      updateMarkers()
    }
  }
)

watch(
  () => props.expenses,
  () => {
    updateMarkers()
  },
  { deep: true }
)
</script>

<template>
  <div style="display: none"></div>
</template>
