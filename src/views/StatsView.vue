<script setup lang="ts">
import { BarChart3 } from 'lucide-vue-next'
</script>

<template>
  <div class="p-8 flex flex-col items-center justify-center min-h-[60vh] text-center">
    <div
      class="h-20 w-20 bg-emerald-500/10 rounded-3xl flex items-center justify-center mb-6 border border-emerald-500/20"
    >
      <BarChart3 class="h-10 w-10 text-emerald-500" />
    </div>
    <h1 class="text-2xl font-bold text-white mb-2">Detailed Analytics</h1>
    <p class="text-slate-400 max-w-xs mx-auto">
      Deep dive into your spending habits and patterns. Coming soon.
    </p>
  </div>
</template>
