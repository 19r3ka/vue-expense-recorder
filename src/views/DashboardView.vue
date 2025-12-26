<script setup lang="ts">
import ScroogeGradeCard from '@/components/dashboard/ScroogeGradeCard.vue'
import VitalityGrade from '@/components/dashboard/VitalityGrade.vue'
import BurnRateVisual from '@/components/dashboard/BurnRateVisual.vue'
import CategoryDistribution from '@/components/dashboard/CategoryDistribution.vue'
import ImpulseSimulator from '@/components/dashboard/ImpulseSimulator.vue'
import TransactionList from '@/components/dashboard/TransactionList.vue'
// Icons for Stats
import { Calendar, Zap } from 'lucide-vue-next'
import { ref } from 'vue'

const emit = defineEmits(['add-expense'])

const store = useExpensesStore()
const budgetStore = useBudgetsStore()
const { activeSummary, categoryDistribution, selectedPeriod } = useDashboardAnalytics()

const isSimulatorOpen = ref(false)

onMounted(() => {
  store.fetchExpenses()
  budgetStore.fetchBudgets()
})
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

    <!-- Main Vitality Area (Focal Point) -->
    <section class="px-4 py-6">
      <div
        class="relative bg-slate-900/40 rounded-3xl border border-slate-800/50 overflow-hidden shadow-2xl"
      >
        <VitalityGrade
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
    <section class="px-4 grid grid-cols-12 gap-4">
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

    <!-- Transactions List -->
    <section class="mt-4">
      <TransactionList :expenses="activeSummary.expenses" @add-expense="emit('add-expense')" />
    </section>

    <!-- Overlays -->
    <ImpulseSimulator :open="isSimulatorOpen" @close="isSimulatorOpen = false" />
  </div>
</template>
