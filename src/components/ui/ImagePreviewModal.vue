<template>
  <TransitionRoot appear :show="isOpen" as="template">
    <Dialog as="div" @close="close" class="relative z-50">
      <TransitionChild
        as="template"
        enter="duration-300 ease-out"
        enter-from="opacity-0"
        enter-to="opacity-100"
        leave="duration-200 ease-in"
        leave-from="opacity-100"
        leave-to="opacity-0"
      >
        <div class="fixed inset-0 bg-black/90 backdrop-blur-sm" />
      </TransitionChild>

      <div class="fixed inset-0 overflow-y-auto">
        <div class="flex min-h-full items-center justify-center p-4 text-center">
          <TransitionChild
            as="template"
            enter="duration-300 ease-out"
            enter-from="opacity-0 scale-95"
            enter-to="opacity-100 scale-100"
            leave="duration-200 ease-in"
            leave-from="opacity-100 scale-100"
            leave-to="opacity-0 scale-95"
          >
            <DialogPanel
              class="w-full max-w-4xl transform overflow-hidden rounded-2xl bg-transparent p-1 text-left align-middle shadow-xl transition-all"
            >
              <div class="relative group">
                <!-- Close Button -->
                <button
                  @click="close"
                  class="absolute top-4 right-4 z-10 p-2 bg-black/50 hover:bg-black/70 rounded-full text-white transition-colors"
                >
                  <X class="w-6 h-6" />
                </button>

                <!-- Action Bar -->
                <div
                  class="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-4 z-10 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <button
                    @click="handleDelete"
                    class="p-3 bg-red-600/90 hover:bg-red-700 rounded-full text-white shadow-lg transition-transform hover:scale-105"
                    title="Delete Receipt"
                  >
                    <Trash2 class="w-5 h-5" />
                  </button>
                </div>

                <!-- Image -->
                <div
                  class="overflow-auto max-h-[85vh] flex items-center justify-center bg-black/20 rounded-xl"
                  @wheel.prevent="handleWheel"
                >
                  <img
                    :src="imageUrl"
                    alt="Receipt"
                    class="max-w-full object-contain transition-transform duration-200 cursor-grab active:cursor-grabbing"
                    :style="{ transform: `scale(${scale})` }"
                    @mousedown="startDrag"
                    @mousemove="drag"
                    @mouseup="stopDrag"
                    @mouseleave="stopDrag"
                  />
                </div>
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </div>
    </Dialog>
  </TransitionRoot>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { TransitionRoot, TransitionChild, Dialog, DialogPanel } from '@headlessui/vue'
import { X, Trash2 } from 'lucide-vue-next'

const props = defineProps<{
  isOpen: boolean
  imageUrl: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'delete'): void
}>()

const scale = ref(1)
const isDragging = ref(false)
const startPos = ref({ x: 0, y: 0 })

// Reset scale on open
watch(
  () => props.isOpen,
  (newVal) => {
    if (newVal) scale.value = 1
  }
)

const close = () => {
  emit('close')
}

const handleDelete = () => {
  if (confirm('Are you sure you want to delete this receipt? This cannot be undone.')) {
    emit('delete')
    close()
  }
}

const handleWheel = (e: WheelEvent) => {
  if (e.ctrlKey || e.metaKey) {
    const delta = e.deltaY * -0.01
    scale.value = Math.min(Math.max(0.5, scale.value + delta), 4)
  }
}

// Simple drag implementation (future: standard composable)
const startDrag = (e: MouseEvent) => {
  isDragging.value = true
  startPos.value = { x: e.clientX, y: e.clientY }
}

const drag = (_e: MouseEvent) => {
  if (!isDragging.value) return
  // Would implement pan logic here with translate transform
}

const stopDrag = () => {
  isDragging.value = false
}
</script>
