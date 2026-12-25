<script setup lang="ts">
import { Wallet } from 'lucide-vue-next'
import { computed } from 'vue'
import { budgetStatus } from '@/utils/budgetStatus'

const props = withDefaults(
  defineProps<{ budgets?: Array<{ id: string; name: string; limit: number; spent: number }> }>(),
  { budgets: () => [] }
)
const rows = computed(() =>
  props.budgets.map((b) => ({
    ...b,
    status: budgetStatus(b.limit, b.spent),
    percent: b.limit > 0 ? Math.min(100, Math.round((b.spent / b.limit) * 100)) : 0
  }))
)
</script>

<template>
  <div class="p-8 space-y-4">
    <div class="flex items-center gap-2">
      <Wallet class="h-8 w-8 text-indigo-500" />
      <h1 class="text-2xl font-bold">Budget Planning</h1>
    </div>
    <p v-if="rows.length === 0">No budgets yet</p>
    <div v-for="row in rows" :key="row.id" class="budget-row" :data-status="row.status">
      <span>{{ row.name }}</span>
      <span>{{ row.status }}</span>
      <progress :value="row.percent" max="100" />
    </div>
  </div>
</template>
