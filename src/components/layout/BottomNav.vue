<script setup lang="ts">
import {
  LayoutDashboard,
  BarChart3,
  Wallet,
  Settings,
  Plus,
  Camera,
  Receipt,
  Loader2
} from 'lucide-vue-next'
import { ref } from 'vue'
import CameraCapture from '@/components/ui/CameraCapture.vue'
import type { ReceiptImageMetadata } from '@/schemas/receipt.schema'

const emit = defineEmits(['add-expense', 'quick-scan'])

const isMenuOpen = ref(false)

const toggleMenu = () => {
  isMenuOpen.value = !isMenuOpen.value
}

const handleAddManual = () => {
  isMenuOpen.value = false
  emit('add-expense')
}

const handleQuickScan = (data: { blob: Blob; metadata: ReceiptImageMetadata }) => {
  isMenuOpen.value = false
  emit('quick-scan', data)
}
</script>

<template>
  <div class="fixed bottom-0 left-0 z-50 w-full">
    <!-- Overlay when menu is open -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="isMenuOpen"
        @click="isMenuOpen = false"
        class="fixed inset-0 bg-slate-950/40 backdrop-blur-sm -z-10"
      ></div>
    </Transition>

    <!-- Navigation Bar -->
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

      <router-link to="/log-day" custom v-slot="{ isExactActive, navigate }">
        <button
          @click="navigate"
          :class="[
            'group flex flex-1 flex-col items-center justify-center gap-1 transition-colors pt-1',
            isExactActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
          ]"
        >
          <span class="text-[10px] font-bold">Log Day</span>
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

    <!-- Centered FAB Group -->
    <div class="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-4">
      <!-- Sub-actions -->
      <Transition
        enter-active-class="transition duration-300 ease-out"
        enter-from-class="translate-y-10 opacity-0 scale-50"
        enter-to-class="translate-y-0 opacity-100 scale-100"
        leave-active-class="transition duration-200 ease-in"
        leave-from-class="translate-y-0 opacity-100 scale-100"
        leave-to-class="translate-y-10 opacity-0 scale-50"
      >
        <div v-if="isMenuOpen" class="flex flex-col gap-3 mb-2">
          <!-- Quick Scan Action -->
          <div class="flex items-center gap-3 justify-end group">
            <span
              class="bg-slate-900 text-white text-[10px] font-bold px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity uppercase tracking-wider"
              >Quick Scan</span
            >
            <CameraCapture minimal @capture="handleQuickScan">
              <template #default="{ isCompressing }">
                <div
                  class="h-12 w-12 rounded-full bg-amber-500 text-white shadow-xl flex items-center justify-center transition-transform hover:scale-110 active:scale-95"
                >
                  <Loader2 v-if="isCompressing" class="h-5 w-5 animate-spin" />
                  <Camera v-else class="h-5 w-5" />
                </div>
              </template>
            </CameraCapture>
          </div>

          <!-- Manual Add Action -->
          <button @click="handleAddManual" class="flex items-center gap-3 justify-end group">
            <span
              class="bg-slate-900 text-white text-[10px] font-bold px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity uppercase tracking-wider"
              >Add Manual</span
            >
            <div
              class="h-12 w-12 rounded-full bg-indigo-600 text-white shadow-xl flex items-center justify-center transition-transform hover:scale-110 active:scale-95"
            >
              <Receipt class="h-5 w-5" />
            </div>
          </button>
        </div>
      </Transition>

      <!-- Main Toggle Button -->
      <button
        @click="toggleMenu"
        :class="[
          'flex h-14 w-14 items-center justify-center rounded-full shadow-2xl ring-8 ring-background transition-all duration-300',
          isMenuOpen
            ? 'bg-slate-800 text-white rotate-45'
            : 'bg-primary text-primary-foreground hover:scale-105'
        ]"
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
