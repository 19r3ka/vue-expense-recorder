<script setup lang="ts">
import { computed } from 'vue'
import ExpenseListItem from '@/components/ExpensesListItem.vue'
import { useExpensesStore } from '@/stores/expenses'
import { formatDate } from '@/utils/formatters'

const store = useExpensesStore()

const groupedExpenses = computed(() => {
  const groups: Record<string, typeof store.expenses> = {}

  store.expenses.forEach((expense) => {
    const date = expense.date.split('T')[0]
    if (!groups[date]) groups[date] = []
    groups[date].push(expense)
  })

  return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]))
})
</script>

<template>
  <div class="space-y-8">
    <div v-if="store.expenses.length === 0 && !store.isLoading" class="text-center py-20">
      <div
        class="inline-flex h-20 w-20 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 mb-4"
      >
        <span class="text-4xl text-slate-300">empty</span>
      </div>
      <p class="text-slate-500 dark:text-slate-400">No expenses recorded yet.</p>
    </div>

    <div v-for="[date, items] in groupedExpenses" :key="date" class="space-y-4">
      <h3
        class="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider px-2"
      >
        {{ formatDate(date) }}
      </h3>
      <div class="grid gap-3">
        <ExpenseListItem v-for="expense in items" :key="expense.id" :expense="expense" />
      </div>
    </div>
  </div>
</template>
