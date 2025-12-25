<script setup lang="ts">
import { ReceiptText, Plus } from 'lucide-vue-next'

defineEmits(['add-expense'])
</script>

<template>
  <div class="px-5 py-8">
    <div
      class="flex flex-col items-center justify-center py-12 px-6 text-center rounded-3xl border-2 border-dashed border-border bg-card/30"
    >
      <div
        class="w-20 h-20 rounded-full bg-secondary flex items-center justify-center mb-4 shadow-inner"
      >
        <ReceiptText class="h-10 w-10 text-muted-foreground" />
      </div>
      <h4 class="text-lg font-semibold text-foreground mb-1">No expenses yet</h4>
      <p class="text-sm text-muted-foreground max-w-[200px]">
        Start tracking your spending to see your history here.
      </p>
      <button
        @click="$emit('add-expense')"
        class="mt-6 px-6 py-2.5 bg-card text-foreground rounded-xl shadow-sm border border-border font-medium text-sm flex items-center gap-2 hover:bg-secondary transition-colors"
      >
        <Plus class="h-4 w-4" />
        Record Expense
      </button>
    </div>
  </div>
</template>
