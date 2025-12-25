<script setup lang="ts">
import { onMounted, computed } from 'vue'
import { useExpensesStore } from '@/stores/expenses'
import { useBudgetsStore } from '@/stores/budgets'
import { useScroogeIndex } from '@/composables/useScroogeIndex'
import BudgetSummaryCard from '@/components/dashboard/BudgetSummaryCard.vue'
import StatCard from '@/components/dashboard/StatCard.vue'
import HealthScoreCard from '@/components/dashboard/HealthScoreCard.vue'
import TransactionList from '@/components/dashboard/TransactionList.vue'
// Icons for Stats
import { Sprout, Ruler } from 'lucide-vue-next'
import { useFormatting } from '@/composables/formatting/useFormattingProvider'

const emit = defineEmits(['add-expense'])

const store = useExpensesStore()
const budgetStore = useBudgetsStore()
const { formatHeight } = useFormatting()
const { scroogeIndex, grade, velocityScore, disciplineScore, qualityScore } = useScroogeIndex()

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
  <div class="space-y-3 pt-2">
    <section class="p-4 space-y-3">
      <!-- 3.1 The Canvas and Ledger Elements -->
      <HealthScoreCard
        :score="scroogeIndex"
        :grade="grade"
        :velocity="velocityScore"
        :discipline="disciplineScore"
        :quality="qualityScore"
      />

      <BudgetSummaryCard
        :remaining="remaining"
        :cap="monthlyCap"
        :currency="currency"
        :health-score="grade"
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
  </div>
</template>
