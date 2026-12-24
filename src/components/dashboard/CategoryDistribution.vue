<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { getCategoryLabel } from '@/utils/categoryLabel'

interface CategoryItem {
  name: string
  amount: number
}

const props = defineProps<{
  distribution: CategoryItem[]
  totalSpend: number
}>()

const { t } = useI18n()

const sortedDistribution = computed(() =>
  [...props.distribution].sort((a, b) => b.amount - a.amount)
)
</script>

<template>
  <Card class="bg-slate-900/50 border-slate-800">
    <CardHeader class="pb-2">
      <CardTitle class="text-[10px] uppercase font-bold tracking-widest text-slate-500 font-mono">
        Spend Distribution
      </CardTitle>
    </CardHeader>
    <CardContent>
      <div class="space-y-4">
        <div
          v-if="sortedDistribution.length === 0"
          class="py-8 text-center text-xs text-slate-600 italic"
        >
          No transactions recorded for this period.
        </div>

        <div v-for="item in sortedDistribution" :key="item.name" class="space-y-1.5">
          <div class="flex justify-between items-end text-[10px] font-mono">
            <span class="text-slate-300 uppercase truncate">{{
              getCategoryLabel(item.name, t)
            }}</span>
            <span class="text-slate-400 tabular-nums">
              {{ ((item.amount / totalSpend) * 100).toFixed(0) }}%
            </span>
          </div>

          <div class="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
            <div
              class="h-full bg-indigo-500 transition-all duration-1000"
              :style="{ width: `${(item.amount / totalSpend) * 100}%` }"
            ></div>
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
