<script setup lang="ts">
import { onMounted, computed } from 'vue'
import { useExpensesStore } from '@/stores/expenses'
import { useBudgetsStore } from '@/stores/budgets'
import { useDashboardAnalytics } from '@/composables/useDashboardAnalytics'
import BudgetSummaryCard from '@/components/dashboard/BudgetSummaryCard.vue'
import StatCard from '@/components/dashboard/StatCard.vue'
import ScroogeGradeCard from '@/components/dashboard/ScroogeGradeCard.vue'
import BurnRateVisual from '@/components/dashboard/BurnRateVisual.vue'
import CategoryBreakdown from '@/components/dashboard/CategoryBreakdown.vue'
import ImpulseSimulator from '@/components/dashboard/ImpulseSimulator.vue'
import TransactionList from '@/components/dashboard/TransactionList.vue'
// Icons for Stats
import { Sprout, Ruler, Calendar, Zap } from 'lucide-vue-next'
import { useFormatting } from '@/composables/formatting/useFormattingProvider'
import { ref } from 'vue'

const emit = defineEmits(['add-expense'])

const store = useExpensesStore()
const budgetStore = useBudgetsStore()
const { formatHeight } = useFormatting()
const { activeSummary, categoryDistribution, selectedPeriod } = useDashboardAnalytics()

const isSimulatorOpen = ref(false)

const totalAmount = computed(() => {
  return store.expenses.reduce((acc, curr) => acc + curr.amount, 0)
})

const currency = computed(() => {
  return store.expenses[0]?.currency || 'USD'
})

// Mock Budget Cap
const monthlyCap = 2450
const remaining = computed(() => monthlyCap - totalAmount.value)

// User Metric Profile (165 cm constraint)
const userHeight = 165

onMounted(() => {
  store.fetchExpenses()
  budgetStore.fetchBudgets()
})
</script>

<template>
  <div class="space-y-3 pt-2 pb-safe">
    <section class="px-4 py-2 flex items-center justify-between">
      <div class="flex items-center gap-2">
        <Calendar class="h-4 w-4 text-slate-500" />
        <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">
          {{ selectedPeriod === 'current' ? 'Current Period' : 'Previous Month' }}
        </span>
      </div>
      <div class="flex bg-slate-900/80 rounded-lg p-1 border border-slate-800">
        <button
          @click="selectedPeriod = 'current'"
          :class="[
            'px-3 py-1 text-[9px] font-bold uppercase rounded-md transition-all',
            selectedPeriod === 'current' ? 'bg-primary text-primary-foreground' : 'text-slate-500'
          ]"
        >
          Current
        </button>
        <button
          @click="selectedPeriod = 'previous'"
          :class="[
            'px-3 py-1 text-[9px] font-bold uppercase rounded-md transition-all',
            selectedPeriod === 'previous' ? 'bg-primary text-primary-foreground' : 'text-slate-500'
          ]"
        >
          Previous
        </button>
      </div>
    </section>

    <section class="p-4 space-y-4">
      <div class="grid grid-cols-1 gap-4">
        <!-- Primary Health Metric -->
        <div class="relative group">
          <ScroogeGradeCard
            :grade="activeSummary.grade"
            :score="activeSummary.score"
            :velocity="activeSummary.velocityScore"
            :discipline="activeSummary.disciplineScore"
            :quality="activeSummary.qualityScore"
          />
          <button
            @click="isSimulatorOpen = true"
            class="absolute top-4 right-4 p-2 rounded-lg bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 transition-colors"
            title="Launch Simulator"
          >
            <Zap class="h-4 w-4" />
          </button>
        </div>

        <!-- Secondary Velocity Metric -->
        <div class="p-4 rounded-xl bg-slate-900/30 border border-slate-800/50">
          <BurnRateVisual :burn="activeSummary.burnRate" :pace="activeSummary.pace" />
        </div>
      </div>

      <!-- Distribution View -->
      <CategoryBreakdown :distribution="categoryDistribution" />

      <BudgetSummaryCard
        :remaining="remaining"
        :cap="monthlyCap"
        :currency="currency"
        :health-score="activeSummary.grade"
      />
      <!-- Stat Grid (High Density) -->
      <div class="grid grid-cols-2 gap-3">
        <StatCard
          title="Optimal BMI Target"
          :value="formatHeight(userHeight)"
          :icon="Ruler"
          icon-color-class="text-primary"
        />

        <StatCard
          title="Nutrition Correlation"
          subtitle="82% <span class='text-health font-bold'>Optimal</span>"
          :icon="Sprout"
          icon-color-class="text-health"
        />
      </div>
    </section>

    <!-- Transactions Section -->
    <TransactionList :expenses="store.expenses" @add-expense="emit('add-expense')" />

    <!-- Overlays -->
    <ImpulseSimulator :open="isSimulatorOpen" @close="isSimulatorOpen = false" />
  </div>
</template>
