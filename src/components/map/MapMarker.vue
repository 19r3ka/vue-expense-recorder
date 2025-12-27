<script setup lang="ts">
import { LMarker, LPopup } from '@vue-leaflet/vue-leaflet'
import { Calendar, Tag } from 'lucide-vue-next'
import type { Expense } from '@/schemas/expense.schema'
import { format } from 'date-fns'

defineProps<{
  expense: Expense
}>()
</script>

<template>
  <l-marker
    v-if="expense.location"
    :lat-lng="[expense.location.latitude, expense.location.longitude]"
  >
    <l-popup>
      <div class="p-1 min-w-[150px]">
        <h4 class="font-bold text-slate-900 border-b border-slate-100 pb-1 mb-2">
          {{ expense.description }}
        </h4>
        <div class="space-y-1.5 text-xs text-slate-600">
          <div class="flex items-center gap-2">
            <Tag class="h-3 w-3" />
            <span>{{ expense.category }}</span>
          </div>
          <div class="flex items-center gap-2">
            <Calendar class="h-3 w-3" />
            <span>{{ format(new Date(expense.date), 'MMM dd, yyyy') }}</span>
          </div>
          <div class="mt-2 text-sm font-bold text-primary">
            {{ expense.amount }} {{ expense.currency }}
          </div>
        </div>
      </div>
    </l-popup>
  </l-marker>
</template>
