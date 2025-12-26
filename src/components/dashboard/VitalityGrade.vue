<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  grade: string
  score: number
  isOverPace: boolean
}>()

const gradeColorClass = computed(() => {
  if (props.grade === 'No Budget Set') return 'text-slate-500'
  if (props.grade.startsWith('A')) return 'text-emerald-500'
  if (props.grade.startsWith('B')) return 'text-blue-500'
  if (props.grade.startsWith('C')) return 'text-amber-500'
  if (props.grade.startsWith('D')) return 'text-orange-500'
  return 'text-rose-500'
})
</script>

<template>
  <div class="flex flex-col items-center justify-center p-6 text-center space-y-2">
    <span class="text-[10px] uppercase font-bold tracking-widest text-slate-500 font-mono">
      Monthly Vitality
    </span>

    <div class="relative">
      <h1
        class="text-8xl font-black font-mono tracking-tighter transition-colors duration-500"
        :class="gradeColorClass"
      >
        {{ grade === 'No Budget Set' ? 'N/A' : grade }}
      </h1>

      <div
        v-if="isOverPace"
        class="absolute -top-2 -right-4 px-2 py-0.5 bg-rose-500 text-white text-[8px] font-bold uppercase rounded-sm animate-pulse"
      >
        Over Pace
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span class="text-xs font-mono text-slate-400 tabular-nums">
        Score: {{ grade === 'No Budget Set' ? '---' : score.toFixed(1) }}
      </span>
    </div>
  </div>
</template>
