<template>
  <div v-if="drafts.length > 0" class="col-span-12 space-y-3">
    <div class="flex items-center justify-between px-1">
      <h4 class="text-[9px] uppercase font-bold text-amber-500 font-mono tracking-widest">
        Pending Receipts ({{ drafts.length }})
      </h4>
    </div>

    <div class="flex gap-3 overflow-x-auto pb-2 px-1 snap-x no-scrollbar">
      <div v-for="draft in drafts" :key="draft.id" class="flex-shrink-0 w-32 snap-start">
        <div
          class="relative w-full aspect-[3/4] rounded-xl bg-slate-900 border border-slate-800 overflow-hidden group hover:border-amber-500/50 transition-all"
        >
          <!-- Main Select Area -->
          <button
            @click="emit('select', draft)"
            class="absolute inset-0 w-full h-full text-left transition-all active:scale-[0.98] outline-none"
          >
            <!-- Thumbnail -->
            <img
              v-if="previews[draft.id]"
              :src="previews[draft.id]"
              class="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity"
            />
            <div v-else class="w-full h-full flex items-center justify-center bg-slate-950">
              <Loader2 class="w-4 h-4 animate-spin text-slate-700" />
            </div>

            <!-- Status Overlay -->
            <div
              v-if="draft.status === 'scanning'"
              class="absolute inset-0 bg-slate-950/40 flex items-center justify-center"
            >
              <div class="flex flex-col items-center gap-1">
                <Loader2 class="w-5 h-5 animate-spin text-amber-500" />
                <span class="text-[8px] font-bold text-amber-500 uppercase">Scanning</span>
              </div>
            </div>

            <!-- Quick Info -->
            <div
              class="absolute bottom-0 inset-x-0 p-2 bg-gradient-to-t from-slate-950 to-transparent"
            >
              <div v-if="draft.ocrData?.amount" class="text-xs font-bold text-white tabular-nums">
                {{ formatCurrency(draft.ocrData.amount, draft.ocrData.currency) }}
              </div>
              <div v-else class="text-[8px] text-slate-400 font-medium truncate">
                {{ draft.status === 'ready' ? 'Ready to process' : 'Wait...' }}
              </div>
            </div>
          </button>

          <!-- Delete Button (Highest Z-index) -->
          <button
            @click.stop="handleDelete(draft.id)"
            class="absolute top-1 right-1 z-10 p-1 rounded-full bg-slate-950/80 text-slate-500 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <X class="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, computed } from 'vue'
import { useDraftsStore } from '@/stores/drafts'
import { db } from '@/db/dexie'
import { Loader2, X } from 'lucide-vue-next'
import type { DraftReceipt } from '@/schemas/receipt.schema'
import { useFormatting } from '@/composables/formatting/useFormattingProvider'

const emit = defineEmits<{
  (e: 'select', draft: DraftReceipt): void
}>()

const store = useDraftsStore()
const drafts = computed(() => store.drafts)
const previews = ref<Record<string, string>>({})

const loadPreviews = async () => {
  for (const draft of drafts.value) {
    if (!previews.value[draft.id]) {
      const receipt = await db.receipts.get(draft.receiptImageId)
      if (receipt) {
        previews.value[draft.id] = URL.createObjectURL(receipt.blob)
      }
    }
  }
}

watch(drafts, loadPreviews, { deep: true })

onMounted(() => {
  store.fetchDrafts()
  loadPreviews()
})

onUnmounted(() => {
  // Cleanup URLs
  Object.values(previews.value).forEach((url) => URL.revokeObjectURL(url))
})

const { formatCurrency } = useFormatting()

const handleDelete = async (id: string) => {
  if (confirm('Delete this pending receipt?')) {
    await store.deleteDraft(id)
    if (previews.value[id]) {
      URL.revokeObjectURL(previews.value[id])
      delete previews.value[id]
    }
  }
}
</script>

<style scoped>
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
