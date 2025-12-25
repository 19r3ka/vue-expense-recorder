<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  burn: number // 0-1 (can exceed 1)
  pace: number // 0-1
}>()

const isOverPace = computed(() => props.burn > props.pace)

const burnPercentage = computed(() => Math.min(100, props.burn * 100))
const pacePercentage = computed(() => Math.min(100, props.pace * 100))

const colorClass = computed(() => {
  if (props.burn > 1) return 'bg-red-600'
  if (isOverPace.value) return 'bg-amber-500'
  return 'bg-green-500'
})
</script>

<template>
  <div class="space-y-2 font-mono">
    <div class="flex justify-between items-end">
      <span class="text-[10px] uppercase text-slate-500 tracking-tighter">Budget Velocity</span>
      <span class="text-[10px] font-bold" :class="isOverPace ? 'text-amber-500' : 'text-green-500'">
        {{ isOverPace ? 'Over Pace' : 'On Track' }}
      </span>
    </div>

    <!-- Dual Metric Progress Bar -->
    <div
      class="relative h-4 w-full bg-slate-800 rounded-sm overflow-hidden border border-slate-700"
    >
      <!-- Pace Indicator (Time) -->
      <div
        class="absolute top-0 left-0 h-full bg-slate-600/30 border-r border-slate-400/50 z-10 transition-all duration-1000"
        :style="{ width: `${pacePercentage}%` }"
      >
        <div class="absolute right-0 top-0 h-full w-px bg-white/20"></div>
      </div>

      <!-- Burn Indicator (Money) -->
      <div
        class="absolute top-0 left-0 h-full transition-all duration-700 ease-out z-0"
        :class="colorClass"
        :style="{ width: `${burnPercentage}%` }"
      ></div>
    </div>

    <div class="flex justify-between text-[8px] text-slate-500 uppercase">
      <div class="flex items-center gap-1">
        <div class="w-1.5 h-1.5 rounded-full" :class="colorClass"></div>
        Burn: {{ (burn * 100).toFixed(0) }}%
      </div>
      <div class="flex items-center gap-1">
        <div class="w-1.5 h-1.5 rounded-full bg-slate-400"></div>
        Pace: {{ (pace * 100).toFixed(0) }}%
      </div>
    </div>
  </div>
</template>
