<script setup lang="ts">
import type { FunctionalComponent } from 'vue'

defineProps<{
  title: string
  subtitle?: string
  value?: string
  icon: FunctionalComponent
  iconColorClass?: string
  trend?: 'up' | 'down' | 'neutral'
  chartPath?: string
}>()
</script>

<template>
  <!-- 3.2 High-density card: Pro-Tool aesthetic -->
  <div
    class="group flex items-center justify-between rounded-2xl border border-border bg-card/40 p-3 hover:bg-card hover:border-border transition-all active:scale-[0.98]"
  >
    <div class="flex flex-col gap-0.5">
      <span class="text-[9px] font-black uppercase tracking-widest text-muted-foreground/80">{{
        title
      }}</span>
      <div class="flex items-baseline gap-1.5 mt-0.5">
        <span
          v-if="value"
          class="font-mono text-[13px] font-black text-foreground tabular-nums tracking-tighter"
          >{{ value }}</span
        >
        <span
          v-if="subtitle"
          class="text-[11px] text-muted-foreground font-bold leading-none"
          v-html="subtitle"
        ></span>
        <slot name="trend-icon" />
      </div>
    </div>
    <div v-if="chartPath" class="h-6 w-11 opacity-40 group-hover:opacity-70 transition-opacity">
      <svg height="100%" preserveAspectRatio="none" viewBox="0 0 50 20" width="100%">
        <path
          :d="chartPath"
          fill="none"
          :class="iconColorClass || 'stroke-primary'"
          stroke-width="2.5"
          vector-effect="non-scaling-stroke"
        ></path>
      </svg>
    </div>
    <div
      v-else
      class="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary/50 text-muted-foreground group-hover:text-foreground transition-colors"
    >
      <component :is="icon" :class="['h-4 w-4', iconColorClass]" />
    </div>
  </div>
</template>
