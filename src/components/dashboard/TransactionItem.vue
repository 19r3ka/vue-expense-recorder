<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Car,
  ShoppingBag,
  Film,
  Dumbbell,
  Coffee,
  Leaf,
  Cookie,
  MoreHorizontal
} from 'lucide-vue-next'
import type { Expense } from '@/schemas/expense.schema'
import type { FunctionalComponent } from 'vue'
import { useFormatting } from '@/composables/formatting/useFormattingProvider'
import { useHealthCorrelation } from '@/composables/health/useHealthCorrelation'

const props = defineProps<{
  expense: Expense
}>()

const isOpen = ref(false)
const { formatCurrency } = useFormatting()
const { assessCategory, getHealthColor } = useHealthCorrelation()

const iconMap: Record<string, FunctionalComponent> = {
  Transport: Car,
  Groceries: ShoppingBag,
  Entertainment: Film,
  Health: Dumbbell,
  Food: Coffee,
  Other: MoreHorizontal,
  Treats: Cookie
}

const getIcon = (category: string) => {
  const key = Object.keys(iconMap).find((k) => category.includes(k)) || 'Other'
  return iconMap[key]
}

const isItemized = computed(() => props.expense.items && props.expense.items.length > 0)
const healthGrade = computed(() => assessCategory(props.expense.category))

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
            <span :class="['uppercase', getHealthColor(healthGrade)]">{{ expense.category }}</span>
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
    <div v-if="isItemized && isOpen" class="flex flex-col px-3 pb-3">
      <div class="mb-2 h-px w-full bg-border/50"></div>
      <div class="flex flex-col gap-0.5 pl-9">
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
      </div>
      <div
        v-if="remainingItemsCount > 0"
        class="mt-1 text-[9px] text-muted-foreground font-mono text-right hover:text-primary cursor-pointer transition-colors pr-2"
      >
        + {{ remainingItemsCount }} more items
      </div>
    </div>
  </div>
</template>
