<script setup lang="ts">
import { computed } from 'vue'
import { Heart } from 'lucide-vue-next'
import { useFormatting } from '@/composables/formatting/useFormattingProvider'
import { budgetStatus } from '@/utils/budgetStatus'

const props = defineProps<{
  remaining: number
  cap: number
  currency: string
  healthScore: string
}>()
const status = computed(() => budgetStatus(props.cap, props.cap - props.remaining))

const { formatCurrency } = useFormatting()

const splitCurrency = (val: number, currency: string) => {
  const formatted = formatCurrency(val, currency)
  const parts = formatted.split('.')
  return {
    integer: parts[0],
    fraction: parts[1] || '00'
  }
}
</script>

<template>
  <div
    :data-status="status"
    class="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-2xl shadow-indigo-500/5 transition-all hover:border-primary/20"
  >
    <!-- Background Gradient Glow -->
    <div
      class="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary/5 blur-3xl pointer-events-none"
    ></div>

    <div class="relative z-10 flex flex-col gap-6">
      <div class="flex justify-between items-start">
        <div class="flex flex-col gap-0.5">
          <span class="text-[10px] font-black uppercase tracking-[0.15em] text-muted-foreground"
            >Available Funds</span
          >
          <div class="flex items-baseline gap-1 mt-1">
            <span
              class="font-mono text-4xl font-black text-foreground tracking-tighter tabular-nums"
            >
              {{ splitCurrency(remaining, currency).integer
              }}<span class="text-xl text-muted-foreground opacity-50"
                >.{{ splitCurrency(remaining, currency).fraction }}</span
              >
            </span>
          </div>
        </div>

        <div class="flex flex-col items-end gap-1.5">
          <div
            class="flex items-center gap-1.5 rounded-lg border border-health/20 bg-health/5 pl-2 pr-3 py-1 shadow-sm"
          >
            <Heart class="h-3.5 w-3.5 text-health fill-health/20" />
            <span class="font-mono text-[11px] font-black text-health">{{ healthScore }}</span>
          </div>
          <span class="text-[9px] font-black uppercase tracking-widest text-muted-foreground"
            >Stat Health</span
          >
        </div>
      </div>

      <div class="space-y-3">
        <div
          class="flex justify-between text-[10px] font-bold text-muted-foreground uppercase tracking-widest"
        >
          <div class="flex flex-col">
            <span class="text-foreground/80">{{ formatCurrency(cap, currency) }}</span>
            <span class="text-[8px] mt-0.5 opacity-60">Monthly Limit</span>
          </div>
          <div class="flex flex-col items-end">
            <span class="text-primary">{{ Math.round(((cap - remaining) / cap) * 100) }}%</span>
            <span class="text-[8px] mt-0.5 opacity-60 text-right">Utilization</span>
          </div>
        </div>

        <div
          class="h-1.5 w-full rounded-full bg-secondary overflow-hidden shadow-inner ring-1 ring-white/5"
        >
          <div
            class="h-full rounded-full bg-gradient-to-r from-primary via-indigo-400 to-indigo-300 transition-all duration-1000 ease-out"
            :style="{ width: `${Math.min(100, ((cap - remaining) / cap) * 100)}%` }"
          ></div>
        </div>
      </div>
    </div>
  </div>
</template>
