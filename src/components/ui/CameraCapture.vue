<template>
  <div class="camera-capture" :class="{ 'inline-block': minimal }">
    <!-- Hidden File Input -->
    <input type="file" ref="fileInput" accept="image/*" class="hidden" @change="handleFileSelect" />

    <!-- Minimal Variant (Just the trigger, no styling) -->
    <div v-if="minimal" @click="triggerCamera" class="cursor-pointer">
      <slot :is-compressing="isCompressing"></slot>
    </div>

    <!-- Default Variant (Large dashed box) -->
    <button
      v-else
      type="button"
      @click="triggerCamera"
      class="flex flex-col items-center justify-center p-3 rounded-lg border-2 border-dashed border-gray-300 hover:border-blue-500 hover:bg-blue-50 transition-colors group w-full min-h-[120px]"
      :class="{ 'opacity-50 pointer-events-none': isCompressing }"
    >
      <div v-if="isCompressing" class="flex flex-col items-center gap-2">
        <svg
          class="animate-spin h-6 w-6 text-blue-500"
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
        <span class="text-sm text-gray-500">Processing...</span>
      </div>

      <div v-else class="flex flex-col items-center gap-2">
        <div
          class="p-3 rounded-full bg-gray-100 group-hover:bg-blue-100 text-gray-500 group-hover:text-blue-600 transition-colors"
        >
          <Camera class="w-6 h-6" />
        </div>
        <span class="text-sm font-medium text-gray-600 group-hover:text-blue-700">
          Capture Receipt
        </span>
        <span class="text-xs text-gray-400">Camera or Gallery</span>
      </div>
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Camera } from 'lucide-vue-next'
import { useImageCompression } from '@/composables/useImageCompression'
import type { ReceiptImageMetadata } from '@/schemas/receipt.schema'

defineProps<{
  minimal?: boolean
}>()

const emit = defineEmits<{
  (e: 'capture', data: { blob: Blob; metadata: ReceiptImageMetadata }): void
  (e: 'error', message: string): void
}>()

const fileInput = ref<HTMLInputElement | null>(null)
const { compressImage, isCompressing } = useImageCompression()

const triggerCamera = () => {
  fileInput.value?.click()
}

const handleFileSelect = async (event: Event) => {
  const input = event.target as HTMLInputElement
  if (!input.files || input.files.length === 0) return

  const file = input.files[0]

  // Validate basic type before processing
  if (!file.type.startsWith('image/')) {
    emit('error', 'Please select a valid image file')
    return
  }

  const result = await compressImage(file)

  if (result) {
    emit('capture', result)
  } else {
    emit('error', 'Failed to process image. Please try again.')
  }

  // Reset input so same file can be selected again if needed
  input.value = ''
}
</script>
