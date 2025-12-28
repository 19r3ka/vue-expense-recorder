<template>
  <div
    v-if="status !== 'idle'"
    class="flex items-center gap-2 text-sm text-gray-600 bg-gray-50 px-3 py-1.5 rounded-full border border-gray-100 transition-all duration-300"
  >
    <!-- Icon State -->
    <div class="relative w-4 h-4 flex items-center justify-center">
      <svg
        v-if="isScanning"
        class="animate-spin h-4 w-4 text-blue-500"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle
          class="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          stroke-width="4"
        ></circle>
        <path
          class="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        ></path>
      </svg>
      <svg
        v-else-if="status === 'ready'"
        class="h-4 w-4 text-green-500"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>
    </div>

    <!-- Text State -->
    <span
      :class="{ 'text-blue-600': isScanning, 'text-green-600': status === 'ready' }"
      class="font-medium"
    >
      {{ label }}
    </span>

    <!-- Progress Bar (Scanning only) -->
    <div
      v-if="isScanning && progress > 0"
      class="w-12 h-1 bg-gray-200 rounded-full overflow-hidden ml-1"
    >
      <div
        class="h-full bg-blue-500 transition-all duration-300 ease-out"
        :style="{ width: `${progress * 100}%` }"
      ></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  status: string
  progress: number
  isScanning: boolean
}>()

const label = computed(() => {
  if (props.isScanning) return 'Scanning...'
  if (props.status === 'ready') return 'Text Ready'
  return props.status
})
</script>
