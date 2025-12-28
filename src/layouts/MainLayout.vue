<script setup lang="ts">
import { ref } from 'vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import BottomNav from '@/components/layout/BottomNav.vue'
import NewExpenseForm from '@/components/ExpenseFormNew.vue'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { createFormattingProvider } from '@/composables/formatting/useFormattingProvider'
import type { DraftReceipt, ReceiptImageMetadata } from '@/schemas/receipt.schema'
import { useOCR } from '@/composables/useOCR'
import { useDraftsStore } from '@/stores/drafts'
import { toast } from 'vue-sonner'

// Initialize the formatting provider for all children
createFormattingProvider()

const isAddingExpense = ref(false)
const activeDraft = ref<DraftReceipt | null>(null)

const { scanImage } = useOCR()
const draftsStore = useDraftsStore()

function handleAddExpense(draft?: DraftReceipt) {
  activeDraft.value = draft || null
  isAddingExpense.value = true
}

async function handleQuickScan(data: { blob: Blob; metadata: ReceiptImageMetadata }) {
  const result = await draftsStore.saveDraft(data.blob, data.metadata)
  if (result.success) {
    toast.success('Receipt captured! Processing in background...')

    // Trigger OCR in background
    const ocrResult = await scanImage(data.blob)
    if (ocrResult) {
      await draftsStore.updateDraftStatus(result.data.id, 'ready', ocrResult)
      toast.success('OCR Processing complete!')
    } else {
      await draftsStore.updateDraftStatus(result.data.id, 'error')
      toast.error('OCR failed, but receipt is saved.')
    }
  } else {
    toast.error('Failed to save receipt.')
  }
}

function handleExpenseSaved() {
  isAddingExpense.value = false
  activeDraft.value = null
}

function handleCancel() {
  isAddingExpense.value = false
  activeDraft.value = null
}
</script>

<template>
  <div
    class="min-h-screen bg-background font-display text-foreground antialiased overflow-x-hidden relative selection:bg-primary/30"
  >
    <!-- 3.1 Header: Sticky, backdrop-blurred -->
    <AppHeader />

    <!-- 3.1 The Canvas: constrained to max-w-lg mx-auto -->
    <main class="w-full max-w-lg mx-auto pb-32">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" @add-expense="handleAddExpense" />
        </transition>
      </router-view>
    </main>

    <!-- 3.1 The Action Zone: Fixed footer with centered FAB -->
    <BottomNav @add-expense="handleAddExpense" @quick-scan="handleQuickScan" />

    <!-- Add Expense Modal (Action Zone / FAB target) -->
    <div
      v-if="isAddingExpense"
      class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-md transition-all"
    >
      <Card class="w-full max-w-lg shadow-2xl border border-border bg-card">
        <CardHeader class="pb-2">
          <CardTitle class="text-2xl font-bold">New Expense</CardTitle>
          <CardDescription>Keep track of your spending habits.</CardDescription>
        </CardHeader>
        <CardContent class="pt-4 max-h-[80vh] overflow-y-auto">
          <NewExpenseForm :initial-draft="activeDraft" @expense-saved="handleExpenseSaved" />
          <Button variant="ghost" class="w-full mt-2 text-muted-foreground" @click="handleCancel">
            Cancel
          </Button>
        </CardContent>
      </Card>
    </div>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
