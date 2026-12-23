<script setup lang="ts">
import { computed } from 'vue'
import TransactionItem from './TransactionItem.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { Camera } from 'lucide-vue-next'
import type { Expense } from '@/schemas/expense.schema'

const props = defineProps<{
  expenses: Expense[]
  viewAll?: boolean
}>()

const emit = defineEmits(['add-expense', 'edit-expense', 'focus-expense', 'toggle-view-all'])

const sortedExpenses = computed(() =>
  [...props.expenses].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
)
</script>

<template>
  <div>
    <!-- Sticky Subheader for List Density -->
    <div
      class="sticky top-14 z-30 flex items-center justify-between bg-background/80 backdrop-blur-md border-b border-border px-4 py-2 mt-2"
    >
      <h2 class="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
        Recent Activity
      </h2>
      <div class="flex items-center gap-3">
        <button
          class="text-[9px] font-bold text-muted-foreground hover:text-primary transition-colors uppercase tracking-widest"
          @click="emit('toggle-view-all')"
        >
          {{ viewAll ? 'View Month' : 'View All' }}
        </button>
      </div>
    </div>

    <div v-if="sortedExpenses.length > 0" class="flex flex-col w-full divide-y divide-border/50">
      <TransactionItem
        v-for="expense in sortedExpenses"
        :key="expense.id"
        :expense="expense"
        @edit="$emit('edit-expense', $event)"
        @focus="$emit('focus-expense', $event)"
      />
    </div>
    <EmptyState
      v-else
      :icon="Camera"
      title="No expenses yet"
      description="Start your journey by capturing your first receipt."
      action-label="Add Expense"
      @action="$emit('add-expense')"
    />
  </div>
</template>
