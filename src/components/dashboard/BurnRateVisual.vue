<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  burn: number // 0 to 1+
  pace: number // 0 to 1
}>()

const burnPercentage = computed(() => Math.min(100, props.burn * 100))
const pacePercentage = computed(() => Math.min(100, props.pace * 100))

const statusColorClass = computed(() => {
  if (props.burn > 1) return 'bg-rose-500'
  if (props.burn > props.pace) return 'bg-amber-500'
  return 'bg-emerald-500'
})
</script>

<template>
  <div class="space-y-3 font-mono">
    <div class="flex justify-between items-end">
      <span class="text-[9px] uppercase font-bold text-slate-500">Budget Velocity</span>
      <span
        class="text-[10px] font-bold tabular-nums"
        :class="statusColorClass.replace('bg-', 'text-')"
      >
        {{ (burn * 100).toFixed(1) }}%
      </span>
    </div>

    <!-- Dual Metric Linear Bar -->
    <div class="relative h-2 w-full bg-slate-800 rounded-full overflow-hidden">
      <!-- Pace Marker (Background) -->
      <div
        class="absolute top-0 left-0 h-full bg-slate-700 transition-all duration-1000 ease-in-out"
        :style="{ width: `${pacePercentage}%` }"
      ></div>

      <!-- Burn Marker (Foreground) -->
      <div
        class="absolute top-0 left-0 h-full transition-all duration-700 ease-out"
        :class="statusColorClass"
        :style="{ width: `${burnPercentage}%` }"
      ></div>
    </div>

    <div class="flex justify-between text-[8px] uppercase text-slate-500">
      <span>Burn</span>
      <span>Pace: {{ (pace * 100).toFixed(0) }}%</span>
    </div>
  </div>
</template>
