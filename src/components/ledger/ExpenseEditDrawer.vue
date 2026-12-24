<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { Dialog, DialogPanel, DialogTitle, TransitionChild, TransitionRoot } from '@headlessui/vue'
import { X, Save, Trash2, MapPin, Map as MapIcon } from 'lucide-vue-next'
import { useExpensesStore } from '@/stores/expenses'
import { Category } from '@/data/categories'
import { currencyCodes } from '@/data/currencies'
import { toCamelCase } from '@/utils/stringUtils'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import type { Expense } from '@/schemas/expense.schema'
import LedgerEntry from '@/components/ledger/LedgerEntry.vue'
import LocationPickerModal from '@/components/map/LocationPickerModal.vue'
import type { GeoLocation } from '@/types/location'
import { useAutoCategorization } from '@/composables/useAutoCategorization'
import { calculateExpenseTotal } from '@/stores/expenses'
import CameraCapture from '@/components/ui/CameraCapture.vue'
import type { ReceiptImageMetadata } from '@/schemas/receipt.schema'
import { db } from '@/db/dexie'
import { useOCR } from '@/composables/useOCR'
import OCRStatusIndicator from '@/components/ui/OCRStatusIndicator.vue'

const props = defineProps<{
  expense: Expense | null
  open: boolean
}>()

const emit = defineEmits(['close'])

const { t } = useI18n()
const store = useExpensesStore()
const { deriveMainCategory } = useAutoCategorization()
const { scanImage, isScanning, progress, status: ocrStatus } = useOCR()

const createEmptyExpense = (): Expense => ({
  id: '',
  userId: '',
  description: '',
  amount: 0,
  currency: 'USD',
  category: 'Other',
  date: new Date().toISOString(),
  items: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
})

const editedExpense = ref<Expense>(createEmptyExpense())
const isMapModalOpen = ref(false)
const showDeleteConfirm = ref(false)

// Receipt refs
const receiptPreviewUrl = ref<string | null>(null)
const newReceiptBlob = ref<Blob | null>(null)
const newReceiptMetadata = ref<ReceiptImageMetadata | null>(null)

const categoryItems = computed(() =>
  Object.keys(Category).map((category) => ({
    label: t(`categories.${toCamelCase(category)}`),
    value: category
  }))
)

const isItemized = computed(() => (editedExpense.value.items?.length ?? 0) > 0)

watch(
  () => props.expense,
  async (newExpense) => {
    if (newExpense) {
      editedExpense.value = {
        ...JSON.parse(JSON.stringify(newExpense)),
        items: newExpense.items || []
      }

      // Cleanup previous URL
      if (receiptPreviewUrl.value) URL.revokeObjectURL(receiptPreviewUrl.value)
      receiptPreviewUrl.value = null
      newReceiptBlob.value = null
      newReceiptMetadata.value = null

      // Load existing receipt if any
      if (newExpense.receiptImageId) {
        try {
          const receipt = await db.receipts.get(newExpense.receiptImageId)
          if (receipt) {
            receiptPreviewUrl.value = URL.createObjectURL(receipt.blob)
          }
        } catch (e) {
          console.error('Failed to load receipt:', e)
        }
      }
    }
  },
  { immediate: true }
)

// Sync amount and category when items change
watch(
  () => editedExpense.value.items,
  (newItems) => {
    if (newItems && newItems.length > 0) {
      editedExpense.value.amount = calculateExpenseTotal(newItems)
      editedExpense.value.category = deriveMainCategory(newItems)
    }
  },
  { deep: true }
)

// Receipt Handlers
async function handleReceiptCapture(data: { blob: Blob; metadata: ReceiptImageMetadata }) {
  newReceiptBlob.value = data.blob
  newReceiptMetadata.value = data.metadata
  editedExpense.value.receiptImageId = data.metadata.id

  if (receiptPreviewUrl.value) URL.revokeObjectURL(receiptPreviewUrl.value)
  receiptPreviewUrl.value = URL.createObjectURL(data.blob)

  toast.success('Receipt attached. Starting OCR...')

  // Trigger OCR
  const ocrResult = await scanImage(data.blob)
  if (ocrResult) {
    if (ocrResult.amount && (editedExpense.value.amount === 0 || !editedExpense.value.amount)) {
      editedExpense.value.amount = ocrResult.amount
      toast.success(`OCR updated amount: ${ocrResult.amount}`)
    }
    if (ocrResult.merchant && !editedExpense.value.description) {
      editedExpense.value.description = ocrResult.merchant
      toast.success(`OCR updated merchant: ${ocrResult.merchant}`)
    }
  }
}

function handleReceiptError(message: string) {
  toast.error(message)
}

async function removeReceipt() {
  if (receiptPreviewUrl.value) URL.revokeObjectURL(receiptPreviewUrl.value)
  receiptPreviewUrl.value = null

  // If it was a newly captured one, clear it
  newReceiptBlob.value = null
  newReceiptMetadata.value = null

  // Clear the ID so it's removed from the expense on save
  editedExpense.value.receiptImageId = undefined
}

async function handleSave() {
  if (!editedExpense.value.id) return

  // Save new receipt if any
  if (newReceiptBlob.value && newReceiptMetadata.value) {
    const receiptResult = await store.uploadReceipt(newReceiptBlob.value, newReceiptMetadata.value)
    if (!receiptResult.success) {
      toast.error('Failed to save receipt image: ' + receiptResult.error.message)
      return
    }
  }

  const result = await store.updateExpense(editedExpense.value as Expense)
  if (result.success) {
    toast.success('Expense updated successfully')
    emit('close')
  } else {
    toast.error(result.error.message)
  }
}

async function handleDelete() {
  if (!editedExpense.value.id) return

  const result = await store.deleteExpense(editedExpense.value.id)
  if (result.success) {
    toast.success('Expense deleted successfully')
    emit('close')
  } else {
    toast.error(result.error.message)
  }
}

function handleLocationConfirm(location: GeoLocation) {
  editedExpense.value.location = location
}
</script>

<template>
  <TransitionRoot as="div" :show="open">
    <Dialog as="div" class="relative z-[100]" @close="emit('close')">
      <TransitionChild
        as="div"
        enter="ease-out duration-300"
        enter-from="opacity-0"
        enter-to="opacity-100"
        leave="ease-in duration-200"
        leave-from="opacity-100"
        leave-to="opacity-0"
      >
        <div class="fixed inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity" />
      </TransitionChild>

      <div class="fixed inset-0 z-10 overflow-y-auto">
        <div
          class="flex min-h-full items-end justify-center p-0 text-center sm:items-center sm:p-4"
        >
          <TransitionChild
            as="div"
            class="w-full"
            enter="ease-out duration-300"
            enter-from="translate-y-full opacity-0 sm:scale-95"
            enter-to="translate-y-0 opacity-100 sm:scale-100"
            leave="ease-in duration-200"
            leave-from="translate-y-0 opacity-100 sm:scale-100"
            leave-to="translate-y-full opacity-0 sm:scale-95"
          >
            <DialogPanel
              class="relative transform overflow-hidden rounded-t-3xl sm:rounded-2xl bg-slate-900 border-t border-slate-800 px-4 pb-12 pt-5 text-left shadow-xl transition-all w-full max-w-lg"
            >
              <div class="flex items-center justify-between mb-6">
                <DialogTitle as="h3" class="text-lg font-bold text-white">
                  Edit Expense
                </DialogTitle>
                <button @click="emit('close')" class="p-2 text-slate-500 hover:text-white">
                  <X class="h-5 w-5" />
                </button>
              </div>

              <div v-if="editedExpense" class="space-y-6">
                <!-- Receipt -->
                <div class="space-y-2">
                  <div class="flex items-center justify-between">
                    <Label class="text-[10px] uppercase font-bold text-slate-500">Receipt</Label>
                    <OCRStatusIndicator
                      :is-scanning="isScanning"
                      :progress="progress"
                      :status="ocrStatus"
                    />
                  </div>
                  <div
                    v-if="receiptPreviewUrl"
                    class="relative rounded-xl border border-slate-800 overflow-hidden group"
                  >
                    <img
                      :src="receiptPreviewUrl"
                      alt="Receipt Preview"
                      class="w-full h-40 object-cover"
                    />
                    <div
                      class="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                    >
                      <Button type="button" variant="destructive" size="sm" @click="removeReceipt">
                        <X class="h-4 w-4 mr-2" />
                        Remove
                      </Button>
                    </div>
                  </div>
                  <CameraCapture
                    v-else
                    @capture="handleReceiptCapture"
                    @error="handleReceiptError"
                  />
                </div>

                <!-- Basic Info -->
                <div class="space-y-4">
                  <div class="space-y-1.5">
                    <Label class="text-[10px] uppercase font-bold text-slate-500"
                      >Description</Label
                    >
                    <Input
                      v-model="editedExpense.description"
                      class="bg-slate-950 border-slate-800 text-white"
                    />
                  </div>

                  <div class="grid grid-cols-2 gap-4">
                    <div class="space-y-1.5">
                      <Label class="text-[10px] uppercase font-bold text-slate-500">Amount</Label>
                      <Input
                        v-model.number="editedExpense.amount"
                        type="number"
                        :readonly="isItemized"
                        class="bg-slate-950 border-slate-800 text-white"
                        :class="{ 'opacity-50': isItemized }"
                      />
                    </div>
                    <div class="space-y-1.5">
                      <Label class="text-[10px] uppercase font-bold text-slate-500">Currency</Label>
                      <Select v-model="editedExpense.currency">
                        <SelectTrigger class="bg-slate-950 border-slate-800 text-white h-10">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem v-for="code in currencyCodes" :key="code" :value="code">
                            {{ code }}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div class="space-y-1.5">
                    <Label class="text-[10px] uppercase font-bold text-slate-500">Category</Label>
                    <Select v-model="editedExpense.category">
                      <SelectTrigger class="bg-slate-950 border-slate-800 text-white h-10">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem
                          v-for="item in categoryItems"
                          :key="item.value"
                          :value="item.value"
                        >
                          {{ item.label }}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <!-- Location -->
                <div class="space-y-2">
                  <Label class="text-[10px] uppercase font-bold text-slate-500">Location</Label>
                  <div class="flex items-center gap-2">
                    <div class="relative flex-grow">
                      <MapPin
                        class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                      />
                      <Input
                        :value="
                          editedExpense.location?.label ||
                          (editedExpense.location
                            ? `${editedExpense.location.latitude.toFixed(4)}, ${editedExpense.location.longitude.toFixed(4)}`
                            : 'No location')
                        "
                        readonly
                        class="pl-10 bg-slate-950 border-slate-800 text-white truncate text-xs"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      @click="isMapModalOpen = true"
                      class="shrink-0 bg-slate-950 border-slate-800"
                    >
                      <MapIcon class="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <!-- Itemization -->
                <div class="space-y-2">
                  <Label class="text-[10px] uppercase font-bold text-slate-500">Items</Label>
                  <LedgerEntry v-model="editedExpense.items" />
                </div>

                <!-- Actions -->
                <div class="pt-4 flex gap-3">
                  <Button
                    variant="destructive"
                    class="flex-1 h-12 font-bold"
                    @click="showDeleteConfirm = true"
                  >
                    <Trash2 class="h-4 w-4 mr-2" />
                    Delete
                  </Button>
                  <Button class="flex-[2] h-12 font-bold" @click="handleSave">
                    <Save class="h-4 w-4 mr-2" />
                    Save Changes
                  </Button>
                </div>
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </div>
    </Dialog>

    <!-- Delete Confirmation -->
    <TransitionRoot as="div" :show="showDeleteConfirm">
      <Dialog as="div" class="relative z-[110]" @close="showDeleteConfirm = false">
        <TransitionChild
          as="div"
          enter="ease-out duration-300"
          enter-from="opacity-0"
          enter-to="opacity-100"
          leave="ease-in duration-200"
          leave-from="opacity-100"
          leave-to="opacity-0"
        >
          <div class="fixed inset-0 bg-slate-950/90 backdrop-blur-md transition-opacity" />
        </TransitionChild>

        <div class="fixed inset-0 z-10 overflow-y-auto">
          <div class="flex min-h-full items-center justify-center p-4 text-center">
            <TransitionChild
              as="div"
              class="w-full"
              enter="ease-out duration-300"
              enter-from="opacity-0 scale-95"
              enter-to="opacity-100 scale-100"
              leave="ease-in duration-200"
              leave-from="opacity-100 scale-100"
              leave-to="opacity-0 scale-95"
            >
              <DialogPanel
                class="relative transform overflow-hidden rounded-2xl bg-slate-900 border border-slate-800 p-6 text-left shadow-xl transition-all w-full max-w-sm"
              >
                <div class="text-center">
                  <div
                    class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/10 text-rose-500 mb-4"
                  >
                    <Trash2 class="h-6 w-6" />
                  </div>
                  <DialogTitle as="h3" class="text-lg font-bold text-white mb-2">
                    Confirm Deletion
                  </DialogTitle>
                  <p class="text-sm text-slate-400 mb-6">
                    Are you sure you want to delete this expense? This action cannot be undone.
                  </p>
                </div>
                <div class="flex gap-3">
                  <Button variant="outline" class="flex-1" @click="showDeleteConfirm = false">
                    Cancel
                  </Button>
                  <Button variant="destructive" class="flex-1" @click="handleDelete">
                    Delete
                  </Button>
                </div>
              </DialogPanel>
            </TransitionChild>
          </div>
        </div>
      </Dialog>
    </TransitionRoot>

    <LocationPickerModal
      :is-open="isMapModalOpen"
      :initial-location="editedExpense.location"
      @close="isMapModalOpen = false"
      @confirm="handleLocationConfirm"
    />
  </TransitionRoot>
</template>
