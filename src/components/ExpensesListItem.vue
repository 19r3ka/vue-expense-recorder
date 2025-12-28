<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { categoryDetails, Category } from '@/data/categories'
import { toCamelCase } from '@/utils/stringUtils'
import { formatCurrency, formatDateTime } from '@/utils/formatters'
import type { Expense } from '@/schemas/expense.schema'
import type { Component } from 'vue'
import {
  Shirt,
  Film,
  Utensils,
  Gift,
  Activity,
  Home,
  Building2,
  User,
  Bus,
  Zap,
  Receipt,
  MapPin,
  Paperclip
} from 'lucide-vue-next'
import { Card } from '@/components/ui/card'

const props = defineProps<{
  expense: Expense
}>()

const emit = defineEmits<{
  (e: 'view-receipt', id: string): void
}>()

const { t } = useI18n()

const iconMap: Record<string, Component> = {
  Clothing: Shirt,
  Entertainment: Film,
  Food: Utensils,
  GiftDonation: Gift,
  HealthPersonalCare: Activity,
  HouseholdSupply: Home,
  Housing: Building2,
  Personal: User,
  Transportation: Bus,
  Utilities: Zap,
  Other: Receipt
}

const colorMap: Record<string, string> = {
  blue: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
  teal: 'bg-teal-100 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400',
  green: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
  lime: 'bg-lime-100 text-lime-600 dark:bg-lime-900/30 dark:text-lime-400',
  'light-blue': 'bg-sky-100 text-sky-600 dark:bg-sky-900/30 dark:text-sky-400',
  brown: 'bg-amber-100 text-amber-900 dark:bg-amber-900/30 dark:text-amber-400',
  'blue-grey': 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  purple: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
  amber: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
  'deep-orange': 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400'
}

const categoryInfo = computed(() => {
  const cat = props.expense.category as Category
  const details = categoryDetails[cat]
  return {
    icon: iconMap[cat] || Receipt,
    colorClass: colorMap[details?.color] || colorMap['green'],
    label: t(`categories.${toCamelCase(cat)}`)
  }
})

const handleReceiptClick = (e: MouseEvent) => {
  if (props.expense.receiptImageId) {
    e.stopPropagation() // Prevent opening the edit sheet
    emit('view-receipt', props.expense.receiptImageId)
  }
}
</script>

<template>
  <Card
    class="overflow-hidden border-none shadow-sm hover:shadow-md transition-shadow bg-white dark:bg-slate-900"
  >
    <div class="flex items-center p-4 gap-4">
      <div
        :class="[
          'h-12 w-12 rounded-2xl flex items-center justify-center shrink-0',
          categoryInfo.colorClass
        ]"
      >
        <component :is="categoryInfo.icon" class="h-6 w-6" />
      </div>

      <div class="flex-grow min-w-0">
        <div class="flex items-center justify-between gap-2">
          <h4
            class="font-semibold text-slate-900 dark:text-slate-50 truncate flex items-center gap-2"
          >
            {{ expense.description }}
            <button
              v-if="expense.receiptImageId"
              @click="handleReceiptClick"
              class="inline-flex items-center justify-center p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-blue-500 transition-colors"
              title="View Receipt"
            >
              <Paperclip class="h-3.5 w-3.5" />
            </button>
          </h4>
          <span class="font-bold text-slate-900 dark:text-slate-50 whitespace-nowrap">
            {{ formatCurrency(expense.amount, expense.currency) }}
          </span>
        </div>

        <div class="flex items-center justify-between mt-1">
          <div class="flex flex-col gap-0.5">
            <span class="text-xs font-medium text-slate-500 dark:text-slate-400">
              {{ categoryInfo.label }}
            </span>
            <span
              v-if="expense.location?.label"
              class="text-[10px] text-slate-400 flex items-center gap-1"
            >
              <MapPin class="h-2.5 w-2.5 shrink-0" />
              <span class="truncate max-w-[150px]">{{ expense.location.label }}</span>
            </span>
          </div>
          <span class="text-xs text-slate-400 dark:text-slate-500 self-start mt-1">
            {{ formatDateTime(expense.date).split(',')[1]?.trim() || formatDateTime(expense.date) }}
          </span>
        </div>
      </div>
    </div>
  </Card>
</template>
