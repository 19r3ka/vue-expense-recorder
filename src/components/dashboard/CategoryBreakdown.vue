<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import VueApexCharts from 'vue3-apexcharts'
import { categoryDetails, Category } from '@/data/categories'
import { getCategoryLabel } from '@/utils/categoryLabel'

const props = defineProps<{
  distribution: Array<{ category: string; amount: number; percentage: number }>
}>()

const { t } = useI18n()

const chartOptions = computed(() => ({
  chart: {
    type: 'donut',
    fontFamily: 'JetBrains Mono, monospace',
    background: 'transparent'
  },
  theme: {
    mode: 'dark'
  },
  stroke: {
    show: false
  },
  dataLabels: {
    enabled: false
  },
  plotOptions: {
    pie: {
      donut: {
        size: '75%',
        labels: {
          show: true,
          name: {
            show: true,
            fontSize: '10px',
            offsetY: -5
          },
          value: {
            show: true,
            fontSize: '16px',
            fontWeight: 'bold',
            offsetY: 5,
            formatter: (val: string) => `${Number(val).toFixed(0)}%`
          },
          total: {
            show: true,
            label: 'Total',
            fontSize: '10px',
            color: '#94a3b8',
            formatter: (w: { globals: { seriesTotals: number[] } }) => {
              const total = w.globals.seriesTotals.reduce((a: number, b: number) => a + b, 0)
              return total > 0 ? '100%' : '0%'
            }
          }
        }
      }
    }
  },
  labels: props.distribution.map((d) => getCategoryLabel(d.category, t)),
  colors: props.distribution.map((d) => {
    // Map category to color from categoryDetails
    const cat = d.category as Category
    const colorName = categoryDetails[cat]?.color || 'slate'
    // Basic Tailwind color mapping for ApexCharts
    const colorMap: Record<string, string> = {
      blue: '#3b82f6',
      teal: '#14b8a6',
      green: '#22c55e',
      lime: '#84cc16',
      'light-blue': '#0ea5e9',
      brown: '#a8a29e',
      'blue-grey': '#64748b',
      purple: '#a855f7',
      amber: '#f59e0b',
      'deep-orange': '#f97316',
      grey: '#94a3b8'
    }
    return colorMap[colorName] || '#94a3b8'
  }),
  legend: {
    show: true,
    position: 'bottom',
    fontSize: '10px',
    labels: {
      colors: '#94a3b8'
    },
    markers: {
      width: 8,
      height: 8,
      radius: 2
    }
  },
  tooltip: {
    enabled: true,
    y: {
      formatter: (val: number) => `$${val.toFixed(2)}`
    }
  }
}))

const series = computed(() => props.distribution.map((d) => d.amount))
</script>

<template>
  <Card class="border-none bg-slate-900/30">
    <CardHeader class="pb-2">
      <CardTitle class="text-[10px] uppercase tracking-widest text-slate-400 font-mono">
        Spend Distribution
      </CardTitle>
    </CardHeader>
    <CardContent>
      <div v-if="distribution.length > 0" class="min-h-[250px]">
        <VueApexCharts type="donut" width="100%" :options="chartOptions as any" :series="series" />
      </div>
      <div
        v-else
        class="h-[250px] flex items-center justify-center text-slate-500 text-[10px] uppercase font-mono italic"
      >
        No data for selected period
      </div>
    </CardContent>
  </Card>
</template>
