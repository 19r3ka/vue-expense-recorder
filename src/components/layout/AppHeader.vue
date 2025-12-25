<script setup lang="ts">
import { Bell, Wallet } from 'lucide-vue-next'
</script>

<template>
  <header
    class="sticky top-0 z-40 flex h-14 w-full items-center justify-between border-b border-border bg-background/80 backdrop-blur-xl px-4 transition-all duration-300"
  >
    <div class="flex items-center gap-2.5">
      <div
        class="flex h-8 w-8 items-center justify-center rounded-lg bg-foreground text-background shadow-lg shadow-black/20"
      >
        <Wallet class="h-4.5 w-4.5" />
      </div>
      <div class="flex flex-col">
        <span class="font-mono text-[15px] font-black tracking-tighter text-foreground leading-none"
          >SCROOGE</span
        >
        <span class="text-[8px] font-black tracking-[0.3em] text-muted-foreground uppercase mt-0.5"
          >Pro-Metric v1.0</span
        >
      </div>
    </div>

    <div class="flex items-center gap-2">
      <button
        class="relative rounded-lg p-1.5 text-muted-foreground hover:text-foreground hover:bg-accent transition-all active:scale-90"
      >
        <Bell class="h-4.5 w-4.5" />
        <span
          class="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-danger border-2 border-background"
        ></span>
      </button>
      <div
        class="h-8 w-8 rounded-lg bg-gradient-to-br from-slate-700 to-slate-900 border border-slate-700 ring-2 ring-transparent hover:ring-primary/40 transition-all cursor-pointer overflow-hidden shadow-inner"
      >
        <div class="w-full h-full bg-primary/10"></div>
      </div>
    </div>
  </header>
</template>
