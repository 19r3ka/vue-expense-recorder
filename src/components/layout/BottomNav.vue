<script setup lang="ts">
import { LayoutDashboard, BarChart3, Wallet, Settings, Plus } from 'lucide-vue-next'

const emit = defineEmits(['add-expense'])
</script>

<template>
  <div class="fixed bottom-0 left-0 z-50 w-full">
    <!-- 3.1 Action Zone Footer: backdrop-blur-xl and positioned above safe area -->
    <div
      class="relative flex h-18 w-full items-center justify-around border-t border-border bg-background/80 backdrop-blur-xl px-2 pb-safe"
    >
      <router-link to="/" custom v-slot="{ isExactActive, navigate }">
        <button
          @click="navigate"
          :class="[
            'group flex flex-1 flex-col items-center justify-center gap-1 transition-colors pt-1',
            isExactActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
          ]"
        >
          <LayoutDashboard class="h-6 w-6 transition-transform group-active:scale-90" />
          <span class="text-[10px] font-bold">Ledger</span>
        </button>
      </router-link>

      <router-link to="/stats" custom v-slot="{ isExactActive, navigate }">
        <button
          @click="navigate"
          :class="[
            'group flex flex-1 flex-col items-center justify-center gap-1 transition-colors pt-1',
            isExactActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
          ]"
        >
          <BarChart3 class="h-6 w-6 transition-transform group-active:scale-90" />
          <span class="text-[10px] font-bold">Stats</span>
        </button>
      </router-link>

      <div class="w-16 shrink-0"></div>

      <router-link to="/budget" custom v-slot="{ isExactActive, navigate }">
        <button
          @click="navigate"
          :class="[
            'group flex flex-1 flex-col items-center justify-center gap-1 transition-colors pt-1',
            isExactActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
          ]"
        >
          <Wallet class="h-6 w-6 transition-transform group-active:scale-90" />
          <span class="text-[10px] font-bold">Budget</span>
        </button>
      </router-link>

      <router-link to="/settings" custom v-slot="{ isExactActive, navigate }">
        <button
          @click="navigate"
          :class="[
            'group flex flex-1 flex-col items-center justify-center gap-1 transition-colors pt-1',
            isExactActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
          ]"
        >
          <Settings class="h-6 w-6 transition-transform group-active:scale-90" />
          <span class="text-[10px] font-bold">Settings</span>
        </button>
      </router-link>
    </div>

    <!-- 3.1 Centered FAB -->
    <div class="absolute bottom-6 left-1/2 -translate-x-1/2">
      <button
        @click="emit('add-expense')"
        class="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-2xl shadow-primary/40 ring-8 ring-background hover:scale-105 active:scale-90 transition-all duration-200"
      >
        <Plus class="h-7 w-7 stroke-[3px]" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.pb-safe {
  padding-bottom: env(safe-area-inset-bottom);
}
</style>
