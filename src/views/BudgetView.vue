<script setup lang="ts">
import { Wallet } from 'lucide-vue-next'
</script>

<template>
  <div class="p-8 flex flex-col items-center justify-center min-h-[60vh] text-center">
    <div
      class="h-20 w-20 bg-indigo-500/10 rounded-3xl flex items-center justify-center mb-6 border border-indigo-500/20"
    >
      <Wallet class="h-10 w-10 text-indigo-500" />
    </div>
    <h1 class="text-2xl font-bold text-white mb-2">Budget Planning</h1>
    <p class="text-slate-400 max-w-xs mx-auto">
      Set limits and track your allowance for each category. Coming soon.
    </p>
  </div>
</template>
