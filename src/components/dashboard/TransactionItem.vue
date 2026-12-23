<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  Car,
  Film,
  Dumbbell,
  Coffee,
  Leaf,
  Shirt,
  Gift,
  Home,
  Building2,
  User,
  Zap,
  Receipt,
  Edit2
} from 'lucide-vue-next'
import type { Expense } from '@/schemas/expense.schema'
import type { FunctionalComponent } from 'vue'
import { useI18n } from 'vue-i18n'
import { useFormatting } from '@/composables/formatting/useFormattingProvider'
import { LMap, LTileLayer, LMarker } from '@vue-leaflet/vue-leaflet'
import L from 'leaflet'
import { Button } from '@/components/ui/button'
import { toCamelCase } from '@/utils/stringUtils'

const props = defineProps<{
  expense: Expense
}>()

const emit = defineEmits(['edit', 'focus'])

const isOpen = ref(false)
const { t } = useI18n()
const { formatCurrency } = useFormatting()

const iconMap: Record<string, FunctionalComponent> = {
  Clothing: Shirt,
  Entertainment: Film,
  Food: Coffee,
  GiftDonation: Gift,
  HealthPersonalCare: Dumbbell,
  HouseholdSupply: Home,
  Housing: Building2,
  Personal: User,
  Transportation: Car,
  Utilities: Zap,
  Other: Receipt
}

const getIcon = (category: string) => iconMap[category] || Receipt

const categoryLabel = computed(() => t(`categories.${toCamelCase(props.expense.category)}`))
const isItemized = computed(() => props.expense.items && props.expense.items.length > 0)

const formatDate = (dateStr: string) => {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })
    .format(new Date(dateStr))
    .toUpperCase()
}

const formatTime = (dateStr: string) => {
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: 'numeric' }).format(
    new Date(dateStr)
  )
}

const displayedItems = computed(() => {
  if (!props.expense.items) return []
  return props.expense.items.slice(0, 3)
})

const remainingItemsCount = computed(() => {
  if (!props.expense.items) return 0
  return Math.max(0, props.expense.items.length - 3)
})

const fixLeafletIcon = () => {
  // @ts-expect-error - Leaflet's internal icon URL field is not in its public types
  delete L.Icon.Default.prototype._getIconUrl
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: new URL('leaflet/dist/images/marker-icon-2x.png', import.meta.url).href,
    iconUrl: new URL('leaflet/dist/images/marker-icon.png', import.meta.url).href,
    shadowUrl: new URL('leaflet/dist/images/marker-shadow.png', import.meta.url).href
  })
}

watch(isOpen, (newVal) => {
  if (newVal && props.expense.location) {
    fixLeafletIcon()
  }
})
</script>

<template>
  <div
    :class="[
      'transition-colors border-l-2',
      isItemized && isOpen
        ? 'bg-card/40 border-l-primary'
        : 'hover:bg-white/[0.02] border-l-transparent'
    ]"
  >
    <!-- 3.2 flex-row layout: Icon -> Metadata -> Monospaced Amount -->
    <div
      class="group flex items-center justify-between p-3 cursor-pointer"
      @click="isOpen = !isOpen"
    >
      <div class="flex items-center gap-3 overflow-hidden">
        <div
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors"
          :class="[
            isItemized && isOpen
              ? 'bg-primary/10 text-primary'
              : 'bg-secondary text-muted-foreground group-hover:text-foreground group-hover:bg-accent'
          ]"
        >
          <component :is="getIcon(expense.category)" class="h-4.5 w-4.5" />
        </div>
        <div class="flex flex-col gap-0.5 truncate pr-2">
          <div class="flex items-center gap-2">
            <span
              class="text-[13px] font-medium text-slate-200 truncate group-hover:text-white transition-colors"
            >
              {{ expense.description }}
            </span>
            <span
              v-if="isItemized"
              class="inline-flex items-center rounded-sm px-1 py-0 text-[8px] font-bold text-muted-foreground border border-border bg-secondary"
              >ITEMIZED</span
            >
          </div>
          <div class="flex items-center gap-1.5 text-[9px] text-muted-foreground font-mono">
            <span class="uppercase">{{ categoryLabel }}</span>
            <span class="block h-0.5 w-0.5 rounded-full bg-slate-600"></span>
            <span>{{
              isItemized && isOpen ? formatDate(expense.date) : formatTime(expense.date)
            }}</span>
          </div>
        </div>
      </div>
      <div class="shrink-0 pl-2">
        <p class="font-mono text-[13px] font-bold text-foreground tabular-nums tracking-tight">
          -{{ formatCurrency(expense.amount, expense.currency) }}
        </p>
      </div>
    </div>

    <!-- 3.2 Itemized Support: disclosure pattern -->
    <div v-if="isOpen" class="flex flex-col px-3 pb-3">
      <div class="mb-2 h-px w-full bg-border/50"></div>

      <div class="flex items-center justify-between mb-4 pl-9 pr-2">
        <span class="text-[10px] font-bold text-slate-500 uppercase tracking-tight"
          >Transaction Details</span
        >
        <Button
          variant="ghost"
          size="sm"
          class="h-7 px-2 text-[10px] font-bold text-primary hover:bg-primary/10"
          @click.stop="emit('edit', expense)"
        >
          <Edit2 class="h-3 w-3 mr-1" />
          Edit
        </Button>
      </div>

      <div v-if="isItemized" class="flex flex-col gap-0.5 pl-9 mb-4">
        <div
          v-for="item in displayedItems"
          :key="item.id"
          class="flex items-center justify-between py-1 px-2 text-[11px] rounded-md hover:bg-white/5 transition-colors group/item"
        >
          <div class="flex items-center gap-2 text-slate-400">
            <Leaf class="h-3 w-3 text-health opacity-60" />
            <span class="font-medium text-slate-300">{{ item.description }}</span>
            <span class="text-muted-foreground text-[9px] font-mono" v-if="item.quantity > 1"
              >{{ item.quantity }}x</span
            >
          </div>
          <span
            class="font-mono text-slate-400 tabular-nums group-hover/item:text-white transition-colors"
          >
            {{ formatCurrency(item.total, expense.currency) }}
          </span>
        </div>
        <div
          v-if="remainingItemsCount > 0"
          class="mt-1 text-[9px] text-muted-foreground font-mono text-right hover:text-primary cursor-pointer transition-colors pr-2"
        >
          + {{ remainingItemsCount }} more items
        </div>
      </div>

      <!-- Static Map Detail -->
      <div v-if="expense.location" class="pl-9 mt-2">
        <div
          class="h-32 w-full rounded-xl overflow-hidden border border-slate-800 shadow-lg relative z-0 cursor-pointer hover:border-primary/50 transition-colors group/map"
          @click.stop="emit('focus', expense)"
          title="View on main map"
        >
          <div
            class="absolute inset-0 bg-black/10 group-hover/map:bg-transparent transition-colors z-10 pointer-events-none"
          />
          <l-map
            :zoom="15"
            :center="[expense.location.latitude, expense.location.longitude]"
            :use-global-leaflet="false"
            :options="{
              dragging: false,
              zoomControl: false,
              scrollWheelZoom: false,
              touchZoom: false,
              doubleClickZoom: false,
              maxZoom: 19
            }"
            class="h-full w-full grayscale-[0.5] opacity-80"
          >
            <l-tile-layer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              :max-zoom="19"
              @tileerror="() => console.warn('Offline: Map tiles could not be loaded.')"
            />
            <l-marker :lat-lng="[expense.location.latitude, expense.location.longitude]" />
          </l-map>
        </div>
        <p
          v-if="expense.location.label"
          class="mt-2 text-[10px] text-muted-foreground leading-tight italic"
        >
          {{ expense.location.label }}
        </p>
      </div>
    </div>
  </div>
</template>
