<script setup lang="ts">
import { Settings } from 'lucide-vue-next'
</script>

<template>
  <div class="p-8 flex flex-col items-center justify-center min-h-[60vh] text-center">
    <div
      class="h-20 w-20 bg-slate-500/10 rounded-3xl flex items-center justify-center mb-6 border border-slate-500/20"
    >
      <Settings class="h-10 w-10 text-slate-500" />
    </div>
    <h1 class="text-2xl font-bold text-white mb-2">Settings</h1>
    <p class="text-slate-400 max-w-xs mx-auto">
      Manage your preferences, data export, and account. Coming soon.
    </p>
  </div>
</template>
