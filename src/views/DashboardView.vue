<script setup lang="ts">
import VitalityGrade from '@/components/dashboard/VitalityGrade.vue'
import BurnRateVisual from '@/components/dashboard/BurnRateVisual.vue'
import CategoryDistribution from '@/components/dashboard/CategoryDistribution.vue'
import ImpulseSimulator from '@/components/dashboard/ImpulseSimulator.vue'
import TransactionList from '@/components/dashboard/TransactionList.vue'
import { Calendar, Zap, List, Map as MapIcon } from 'lucide-vue-next'
import { ref, onMounted, computed } from 'vue'
import { useExpensesStore } from '@/stores/expenses'
import { useBudgetsStore } from '@/stores/budgets'
import { useDashboardAnalytics } from '@/composables/useDashboardAnalytics'
import { LMap, LTileLayer } from '@vue-leaflet/vue-leaflet'
import type { Map as LeafletMap } from 'leaflet'
import ExpenseMapCluster from '@/components/map/ExpenseMapCluster.vue'
import ExpenseEditDrawer from '@/components/ledger/ExpenseEditDrawer.vue'
import type { Expense } from '@/schemas/expense.schema'
import DraftsQueue from '@/components/dashboard/DraftsQueue.vue'
import { useDraftsStore } from '@/stores/drafts'
import type { DraftReceipt } from '@/schemas/receipt.schema'

const emit = defineEmits(['add-expense'])

const store = useExpensesStore()
const budgetStore = useBudgetsStore()
const draftsStore = useDraftsStore()
const { activeSummary, categoryDistribution, selectedPeriod } = useDashboardAnalytics()

const isSimulatorOpen = ref(false)
const selectedExpense = ref<Expense | null>(null)
const isEditDrawerOpen = ref(false)
const viewMode = ref<'list' | 'map'>('list')
const mapZoom = ref(12)
const mapCenter = ref<[number, number]>([0, 0])
const ledgerMapRef = ref<InstanceType<typeof LMap> | null>(null)
const ledgerMapInstance = computed(() => {
  if (!ledgerMapRef.value) return null
  return ledgerMapRef.value.leafletObject as LeafletMap | null
})

onMounted(async () => {
  await store.fetchExpenses()
  await budgetStore.fetchBudgets()
  await draftsStore.fetchDrafts()

  // Set initial map center to last expense or current location
  if (store.expenses.length > 0) {
    const lastWithLoc = store.expenses.find((e) => e.location)
    if (lastWithLoc?.location) {
      mapCenter.value = [lastWithLoc.location.latitude, lastWithLoc.location.longitude]
    }
  }
})

function handleEditExpense(expense: Expense) {
  selectedExpense.value = expense
  isEditDrawerOpen.value = true
}

function handleSelectDraft(draft: DraftReceipt) {
  emit('add-expense', draft)
}
</script>

<template>
  <div class="space-y-3 pt-2 pb-safe">
    <!-- Header with Period Toggle -->
    <section class="px-4 py-2 flex items-center justify-between border-b border-slate-800/50">
      <div class="flex items-center gap-2">
        <Calendar class="h-4 w-4 text-slate-500" />
        <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">
          {{ selectedPeriod === 'current' ? 'Current Month' : 'Previous Month' }}
        </span>
      </div>
      <div class="flex bg-slate-900/80 rounded-lg p-1 border border-slate-800">
        <button
          @click="selectedPeriod = 'current'"
          :class="[
            'px-3 py-1 text-[9px] font-bold uppercase rounded-md transition-all',
            selectedPeriod === 'current' ? 'bg-indigo-600 text-white' : 'text-slate-500'
          ]"
        >
          Current
        </button>
        <button
          @click="selectedPeriod = 'previous'"
          :class="[
            'px-3 py-1 text-[9px] font-bold uppercase rounded-md transition-all',
            selectedPeriod === 'previous' ? 'bg-indigo-600 text-white' : 'text-slate-500'
          ]"
        >
          Previous
        </button>
      </div>
    </section>

    <!-- Drafts Queue (Hidden if empty) -->
    <section class="px-4 mt-2">
      <DraftsQueue @select="handleSelectDraft" />
    </section>

    <!-- Main Vitality Area (Focal Point) -->
    <section class="px-4 py-6">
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
    <section v-if="activeSummary" class="px-4 grid grid-cols-12 gap-4">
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
              cat.name
            }}</span>
            <span class="block text-[10px] font-mono text-rose-200 tabular-nums"
              >+${{ cat.variance.toFixed(0) }}</span
            >
          </div>
        </div>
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
            :expenses="activeSummary.expenses"
            @add-expense="emit('add-expense')"
            @edit-expense="handleEditExpense"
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
              :use-global-leaflet="false"
              :options="{ maxZoom: 19 }"
              class="h-full w-full"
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
          </div>
        </div>
      </Transition>
    </section>

    <!-- Overlays -->
    <ImpulseSimulator :open="isSimulatorOpen" @close="isSimulatorOpen = false" />
    <ExpenseEditDrawer
      :open="isEditDrawerOpen"
      :expense="selectedExpense"
      @close="isEditDrawerOpen = false"
    />
  </div>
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
