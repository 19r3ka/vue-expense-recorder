<script setup lang="ts">
import VitalityGrade from '@/components/dashboard/VitalityGrade.vue'
import BurnRateVisual from '@/components/dashboard/BurnRateVisual.vue'
import CategoryDistribution from '@/components/dashboard/CategoryDistribution.vue'
import ImpulseSimulator from '@/components/dashboard/ImpulseSimulator.vue'
import TransactionList from '@/components/dashboard/TransactionList.vue'
import {
  Calendar,
  Zap,
  List,
  Map as MapIcon,
  ChevronLeft,
  ChevronRight,
  Lightbulb
} from 'lucide-vue-next'
import { ref, onMounted, computed, watch, nextTick } from 'vue'
import { useI18n } from 'vue-i18n'
import { format, subMonths } from 'date-fns'
import { getCategoryLabel } from '@/utils/categoryLabel'
import { useExpensesStore } from '@/stores/expenses'
import { useBudgetsStore } from '@/stores/budgets'
import { useSettingsStore } from '@/stores/settings'
import { useDashboardAnalytics } from '@/composables/useDashboardAnalytics'
import { LMap, LTileLayer } from '@vue-leaflet/vue-leaflet'
import type { Map as LeafletMap } from 'leaflet'
import L from 'leaflet'
import { useDebounceFn } from '@vueuse/core'
import ExpenseMapCluster from '@/components/map/ExpenseMapCluster.vue'
import ExpenseEditDrawer from '@/components/ledger/ExpenseEditDrawer.vue'
import type { Expense } from '@/schemas/expense.schema'
import DraftsQueue from '@/components/dashboard/DraftsQueue.vue'
import { useDraftsStore } from '@/stores/drafts'
import type { DraftReceipt } from '@/schemas/receipt.schema'
import EmptyState from '@/components/ui/EmptyState.vue'
import SetupModal from '@/components/onboarding/SetupModal.vue'
import { LEGACY_DASHBOARD, LEGACY_INSIGHTS } from '@/config/flags'

const emit = defineEmits(['add-expense'])

const { t } = useI18n()
const store = useExpensesStore()
const budgetStore = useBudgetsStore()
const draftsStore = useDraftsStore()
const settingsStore = useSettingsStore()
const { activeSummary, categoryDistribution, selectedPeriod } = useDashboardAnalytics()

const currentDate = ref(new Date())
const formattedDate = computed(() => format(currentDate.value, 'MMMM yyyy'))

const isSimulatorOpen = ref(false)
const selectedExpense = ref<Expense | null>(null)
const isEditDrawerOpen = ref(false)
const showAllTransactions = ref(false)
const viewMode = ref<'list' | 'map'>('list')
const displayedTransactions = computed(() =>
  showAllTransactions.value ? store.expenses : activeSummary.value?.expenses ?? []
)
const mapZoom = ref(12)
const mapCenter = ref<[number, number]>([0, 0])
const ledgerMapRef = ref<InstanceType<typeof LMap> | null>(null)
const ledgerMapInstance = computed(() => {
  if (!ledgerMapRef.value) return null
  return ledgerMapRef.value.leafletObject as LeafletMap | null
})
const isUserInteracting = ref(false)

const fitMapToExpenses = useDebounceFn(() => {
  // Don't auto-fit if the user is currently interacting or if the map isn't visible
  if (isUserInteracting.value || !ledgerMapInstance.value) return

  const expensesWithLoc = (activeSummary.value?.expenses || []).filter(
    (e): e is Expense & { location: NonNullable<Expense['location']> } => !!e.location
  )

  if (expensesWithLoc.length === 0) {
    return
  }

  if (expensesWithLoc.length === 1) {
    const loc = expensesWithLoc[0].location!
    ledgerMapInstance.value.flyTo([loc.latitude, loc.longitude], 16, {
      duration: 1.5,
      easeLinearity: 0.25
    })
    return
  }

  const bounds = L.latLngBounds(
    expensesWithLoc.map((e) => [e.location!.latitude, e.location!.longitude])
  )
  ledgerMapInstance.value.fitBounds(bounds, {
    padding: [50, 50],
    maxZoom: 16,
    animate: true,
    duration: 1.0
  })
}, 200)

watch(
  () => activeSummary.value?.expenses,
  (newExpenses) => {
    if (viewMode.value === 'map' && newExpenses) {
      nextTick(() => {
        fitMapToExpenses()
      })
    }
  },
  { deep: true, immediate: false }
)

watch(viewMode, (newMode) => {
  if (newMode === 'map') {
    nextTick(() => {
      setTimeout(() => {
        fitMapToExpenses()
      }, 300)
    })
  }
})

const isSetupOpen = ref(false)

// Month Navigation Logic
function nextMonth() {
  if (selectedPeriod.value === 'previous') {
    selectedPeriod.value = 'current'
    currentDate.value = new Date()
  }
}

function prevMonth() {
  if (selectedPeriod.value === 'current') {
    selectedPeriod.value = 'previous'
    currentDate.value = subMonths(new Date(), 1)
  }
}

onMounted(async () => {
  // Check First Run
  if (settingsStore.isFirstRun) {
    isSetupOpen.value = true
  }

  // Restore Map Location
  if (settingsStore.lastKnownLocation) {
    mapCenter.value = [
      settingsStore.lastKnownLocation.latitude,
      settingsStore.lastKnownLocation.longitude
    ]
  } else {
    // Attempt default geolocation if no stored location (and not first run blocking)
    if (!settingsStore.isFirstRun && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc = { latitude: pos.coords.latitude, longitude: pos.coords.longitude }
          mapCenter.value = [loc.latitude, loc.longitude]
          settingsStore.setLastKnownLocation(loc)
        },
        (err) => console.warn('Geolocation failed', err)
      )
    }
  }

  await store.fetchExpenses()
  await budgetStore.fetchBudgets()
  await draftsStore.fetchDrafts()

  // Sync date with selected period
  if (selectedPeriod.value === 'previous') {
    currentDate.value = subMonths(new Date(), 1)
  }
})

function handleEditExpense(expense: Expense) {
  selectedExpense.value = expense
  isEditDrawerOpen.value = true
}
function handleSelectDraft(draft: DraftReceipt) {
  emit('add-expense', draft)
}

function handleFocusExpense(expense: Expense) {
  if (!expense.location) return
  const location = expense.location

  viewMode.value = 'map'
  nextTick(() => {
    // Wait for map to mount
    setTimeout(() => {
      if (ledgerMapInstance.value) {
        ledgerMapInstance.value.flyTo([location.latitude, location.longitude], 16, {
          duration: 1.5
        })
      }
    }, 300)
  })
}

let interactionTimeout: ReturnType<typeof setTimeout>

function onInteractionStart() {
  clearTimeout(interactionTimeout)
  isUserInteracting.value = true
}

function onInteractionEnd() {
  clearTimeout(interactionTimeout)
  interactionTimeout = setTimeout(() => {
    isUserInteracting.value = false
  }, 1000)
}
</script>

<template>
  <div v-if="LEGACY_DASHBOARD" class="space-y-3 pt-2 pb-safe">
    <!-- Header with Period Toggle -->
    <section class="px-4 py-2 flex items-center justify-between border-b border-slate-800/50">
      <div class="flex items-center gap-2">
        <Calendar class="h-4 w-4 text-slate-500" />
        <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">
          Ledger
        </span>
      </div>
      <div class="flex items-center gap-3 bg-slate-900/80 rounded-lg p-1 border border-slate-800">
        <button
          @click="prevMonth"
          class="p-1 text-slate-500 hover:text-white transition-colors"
          :disabled="selectedPeriod === 'previous'"
          :class="{ 'opacity-30 cursor-not-allowed': selectedPeriod === 'previous' }"
        >
          <ChevronLeft class="h-4 w-4" />
        </button>
        <span
          class="text-[11px] font-bold uppercase font-mono text-indigo-400 min-w-[100px] text-center"
        >
          {{ formattedDate }}
        </span>
        <button
          @click="nextMonth"
          class="p-1 text-slate-500 hover:text-white transition-colors"
          :disabled="selectedPeriod === 'current'"
          :class="{ 'opacity-30 cursor-not-allowed': selectedPeriod === 'current' }"
        >
          <ChevronRight class="h-4 w-4" />
        </button>
      </div>
    </section>

    <!-- Drafts Queue (Hidden if empty) -->
    <section class="px-4 mt-2">
      <DraftsQueue @select="handleSelectDraft" />
    </section>

    <!-- Main Vitality Area (Focal Point) -->
    <section v-if="LEGACY_INSIGHTS" class="px-4 py-6">
      <div
        class="relative bg-slate-900/40 rounded-3xl border border-slate-800/50 overflow-hidden shadow-2xl"
      >
        <VitalityGrade
          v-if="activeSummary"
          :grade="activeSummary.grade"
          :score="activeSummary.score"
          :is-over-pace="activeSummary.isOverPace"
        />

        <button
          @click="isSimulatorOpen = true"
          class="absolute top-4 right-4 p-3 rounded-2xl bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 transition-all active:scale-95"
          title="Launch Simulator"
        >
          <Zap class="h-5 w-5 fill-current" />
        </button>
      </div>
    </section>

    <!-- High-Density Insights Grid -->
    <section
      v-if="LEGACY_INSIGHTS && activeSummary && activeSummary.expenses.length > 0"
      class="px-4 grid grid-cols-12 gap-4"
    >
      <div
        class="col-span-12 sm:col-span-6 bg-slate-900/30 p-4 rounded-2xl border border-slate-800/50"
      >
        <BurnRateVisual :burn="activeSummary.burnRate" :pace="activeSummary.pace" />
      </div>

      <div class="col-span-12 sm:col-span-6">
        <CategoryDistribution
          :distribution="categoryDistribution"
          :total-spend="activeSummary.totalSpend"
        />
      </div>

      <!-- Critical Alerts (Top 3 Over-Budget) -->
      <div v-if="activeSummary.topOverBudgetCategories.length > 0" class="col-span-12 space-y-2">
        <h4 class="text-[9px] uppercase font-bold text-rose-500 font-mono tracking-widest px-1">
          Budget Leakage
        </h4>
        <div class="grid grid-cols-3 gap-2">
          <div
            v-for="cat in activeSummary.topOverBudgetCategories"
            :key="cat.name"
            class="p-2 rounded-xl bg-rose-500/5 border border-rose-500/20 text-center"
          >
            <span class="block text-[8px] uppercase text-rose-400 font-bold truncate">{{
              getCategoryLabel(cat.name, t)
            }}</span>
            <span class="block text-[10px] font-mono text-rose-200 tabular-nums"
              >+${{ cat.variance.toFixed(0) }}</span
            >
          </div>
        </div>
      </div>
    </section>

    <!-- Zero Data State (Pro Tip) -->
    <section v-else-if="LEGACY_INSIGHTS && activeSummary" class="px-4">
      <div
        class="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl p-6 flex flex-col items-center text-center"
      >
        <div
          class="h-12 w-12 rounded-full bg-indigo-500/20 flex items-center justify-center mb-4 text-indigo-400"
        >
          <Lightbulb class="h-6 w-6" />
        </div>
        <h3 class="text-white font-bold mb-2">Pro Tip: Quick Capture</h3>
        <p class="text-slate-400 text-sm mb-4 max-w-xs">
          Did you know? You can snap a photo of a receipt to auto-fill expense details instantly.
        </p>
        <button
          @click="emit('add-expense')"
          class="text-xs font-bold uppercase tracking-widest text-indigo-400 hover:text-indigo-300"
        >
          Try it now
        </button>
      </div>
    </section>

    <!-- Transaction View Toggle -->
    <section class="px-4 mt-6 flex items-center justify-between">
      <h3 class="text-[10px] font-bold uppercase tracking-widest text-slate-500 font-mono">
        Spending Activity
      </h3>
      <div class="flex bg-slate-900/80 rounded-xl p-1 border border-slate-800">
        <button
          @click="viewMode = 'list'"
          :class="[
            'p-2 rounded-lg transition-all',
            viewMode === 'list'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-slate-500'
          ]"
        >
          <List class="h-4 w-4" />
        </button>
        <button
          @click="viewMode = 'map'"
          :class="[
            'p-2 rounded-lg transition-all',
            viewMode === 'map'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-slate-500'
          ]"
        >
          <MapIcon class="h-4 w-4" />
        </button>
      </div>
    </section>

    <!-- Transactions List / Map Content -->
    <section class="mt-2 pb-20">
      <Transition mode="out-in" name="fade">
        <div v-if="viewMode === 'list' && activeSummary" key="list">
          <TransactionList
            :expenses="displayedTransactions"
            :view-all="showAllTransactions"
            @add-expense="emit('add-expense')"
            @edit-expense="handleEditExpense"
            @focus-expense="handleFocusExpense"
            @toggle-view-all="showAllTransactions = !showAllTransactions"
          />
        </div>
        <div v-else-if="viewMode === 'map' && activeSummary" key="map" class="px-4 h-[500px]">
          <div
            class="h-full rounded-2xl overflow-hidden border border-slate-800 shadow-2xl relative z-0"
          >
            <l-map
              ref="ledgerMapRef"
              v-model:zoom="mapZoom"
              v-model:center="mapCenter"
              :options="{ maxZoom: 19 }"
              class="h-full w-full"
              @movestart="onInteractionStart"
              @zoomstart="onInteractionStart"
              @moveend="onInteractionEnd"
              @zoomend="onInteractionEnd"
            >
              <l-tile-layer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                layer-type="base"
                name="OpenStreetMap"
                :max-zoom="19"
                @tileerror="() => console.warn('Offline: Map tiles could not be loaded.')"
              />
              <ExpenseMapCluster :expenses="activeSummary.expenses" :map="ledgerMapInstance" />
            </l-map>

            <!-- Empty State Overlay -->
            <div
              v-if="!activeSummary.expenses.some((e) => e.location)"
              class="absolute inset-0 z-[400] bg-slate-900/80 backdrop-blur-sm flex items-center justify-center pointer-events-auto"
            >
              <EmptyState
                :icon="MapIcon"
                title="No Locations Found"
                description="Add expenses with location data to populate this map."
                action-label="Add Expense"
                @action="emit('add-expense')"
              />
            </div>
          </div>
        </div>
      </Transition>
    </section>

    <!-- Overlays -->
    <ImpulseSimulator
      v-if="LEGACY_INSIGHTS"
      :open="isSimulatorOpen"
      @close="isSimulatorOpen = false"
    />
    <ExpenseEditDrawer
      :open="isEditDrawerOpen"
      :expense="selectedExpense"
      @close="isEditDrawerOpen = false"
    />
    <SetupModal :open="isSetupOpen" @close="isSetupOpen = false" />
  </div>
  <div v-else class="p-8">Legacy analytics hidden</div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
