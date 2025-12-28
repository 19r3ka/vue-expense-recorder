<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useExpensesStore, calculateExpenseTotal } from '@/stores/expenses'
import { useDraftsStore } from '@/stores/drafts'
import { Category } from '@/data/categories'
import { currencyCodes, defaultCurrencyCode } from '@/data/currencies'
import { toCamelCase, generateDescriptionFromItems } from '@/utils/stringUtils'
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
import { toast } from 'vue-sonner'
import { Loader2, MapPin, Wand2, Map as MapIcon, X } from 'lucide-vue-next'
import LocationPickerModal from '@/components/map/LocationPickerModal.vue'
import type { GeoLocation } from '@/types/location'
import type { ExpenseItem } from '@/schemas/expense.schema'
import LedgerEntry from '@/components/ledger/LedgerEntry.vue'
import { useAutoCategorization } from '@/composables/useAutoCategorization'
import CameraCapture from '@/components/ui/CameraCapture.vue'
import type { ReceiptImageMetadata, DraftReceipt, OCRResult } from '@/schemas/receipt.schema'
import { db } from '@/db/dexie'

import { useOCR } from '@/composables/useOCR'
import OCRStatusIndicator from '@/components/ui/OCRStatusIndicator.vue'

const props = defineProps<{
  initialDraft?: DraftReceipt | null
}>()

const emit = defineEmits(['expense-saved'])
const { t } = useI18n()
const store = useExpensesStore()
const draftsStore = useDraftsStore()
const { deriveMainCategory } = useAutoCategorization()
const { scanImage, isScanning, progress, status: ocrStatus } = useOCR()

const form = ref({
  description: '',
  category: '',
  amount: 0,
  currency: defaultCurrencyCode,
  date: new Date().toISOString(),
  location: null as GeoLocation | null,
  items: [] as ExpenseItem[],
  receiptImageId: undefined as string | undefined
})

const receiptMetadata = ref<ReceiptImageMetadata | null>(null)
const receiptBlob = ref<Blob | null>(null)
const receiptPreviewUrl = ref<string | null>(null)

// Load from draft if provided
// Load from draft if provided
const loadFromDraft = async (draft: DraftReceipt) => {
  if (draft.ocrData) {
    if (draft.ocrData.amount) form.value.amount = draft.ocrData.amount
    if (draft.ocrData.datetime) {
      form.value.date = draft.ocrData.datetime
    } else if (draft.ocrData.date) {
      form.value.date = draft.ocrData.date
    }
    if (draft.ocrData.merchant) form.value.description = draft.ocrData.merchant
    if (draft.ocrData.currency) form.value.currency = draft.ocrData.currency

    // items mapping
    if (draft.ocrData.lineItems && draft.ocrData.lineItems.length > 0) {
      form.value.items = draft.ocrData.lineItems.map((item) => ({
        id: crypto.randomUUID(),
        description: item.description,
        category: Category.Other,
        quantity: item.quantity,
        unitPrice: item.unitPrice || item.totalPrice / (item.quantity || 1),
        total: item.totalPrice
      }))
    }
  }

  form.value.receiptImageId = draft.receiptImageId

  // Fetch blob
  const receipt = await db.receipts.get(draft.receiptImageId)
  if (receipt) {
    receiptBlob.value = receipt.blob
    receiptMetadata.value = {
      id: receipt.id,
      mimeType: receipt.mimeType,
      size: receipt.size,
      createdAt: receipt.createdAt
    }
    if (receiptPreviewUrl.value) URL.revokeObjectURL(receiptPreviewUrl.value)
    receiptPreviewUrl.value = URL.createObjectURL(receipt.blob)
  }
}

onMounted(() => {
  if (props.initialDraft) {
    loadFromDraft(props.initialDraft)
  }
})

watch(
  () => props.initialDraft,
  (newDraft) => {
    if (newDraft) {
      loadFromDraft(newDraft)
    }
  },
  { deep: true }
)

const isMapModalOpen = ref(false)

const hasItems = computed(() => form.value.items.length > 0)

const categoryItems = computed(() =>
  Object.keys(Category).map((category) => ({
    label: t(`categories.${toCamelCase(category)}`),
    value: category
  }))
)

// Auto-calculate total when items change
watch(
  () => form.value.items,
  (newItems) => {
    if (newItems.length > 0) {
      // Only overwrite if current values are "empty" or default
      if (form.value.amount === 0) {
        form.value.amount = calculateExpenseTotal(newItems)
      }
      if (!form.value.category) {
        form.value.category = deriveMainCategory(newItems)
      }
    }
  },
  { deep: true }
)

function handleGenerateDescription() {
  const description = generateDescriptionFromItems(form.value.items)
  if (!description) {
    toast.info('Add items to generate a description')
    return
  }

  if (!form.value.description) {
    form.value.description = description
    toast.success('Description updated')
  } else if (form.value.description === description) {
    // Already matches
  } else {
    toast.warning('Description already set. Clear it to auto-generate.')
  }
}

function handleLocationConfirm(location: GeoLocation) {
  form.value.location = location
}

// Receipt Capture Handlers
async function handleReceiptCapture(data: { blob: Blob; metadata: ReceiptImageMetadata }) {
  receiptBlob.value = data.blob
  receiptMetadata.value = data.metadata
  form.value.receiptImageId = data.metadata.id

  if (receiptPreviewUrl.value) URL.revokeObjectURL(receiptPreviewUrl.value)
  receiptPreviewUrl.value = URL.createObjectURL(data.blob)

  toast.success('Receipt attached successfully. Starting OCR...')

  // Trigger OCR
  const ocrResult = await scanImage(data.blob)
  if (ocrResult) {
    handleOCRResult(ocrResult)
  }
}

function handleOCRResult(result: OCRResult) {
  const updates: string[] = []
  const conflicts: string[] = []

  if (result.amount) {
    if (form.value.amount === 0) {
      form.value.amount = result.amount
      updates.push('Amount')
    } else if (Math.abs(form.value.amount - result.amount) > 0.01) {
      conflicts.push('Amount')
    }
  }

  if (result.currency) {
    if (form.value.currency === defaultCurrencyCode) {
      form.value.currency = result.currency
      updates.push('Currency')
    } else if (form.value.currency !== result.currency) {
      conflicts.push('Currency')
    }
  }

  const resultDate = result.datetime || result.date
  if (resultDate) {
    // Basic check: if current form date is "now" (within last 1 minute), overwrite it
    const now = new Date()
    const formDate = new Date(form.value.date)
    if (Math.abs(now.getTime() - formDate.getTime()) < 60000) {
      form.value.date = resultDate
      updates.push('Date/Time')
    } else {
      // Potentially conflicts, but date is often just a guess if not parsed perfectly
      // For now, let's just update if it looks like a "default" date
    }
  }

  if (result.merchant) {
    if (!form.value.description) {
      form.value.description = result.merchant
      updates.push('Merchant')
    } else if (form.value.description !== result.merchant) {
      conflicts.push('Merchant')
    }
  }

  if (result.lineItems && result.lineItems.length > 0) {
    // Only auto-fill if the item list is currently empty or just has a single empty item
    const isEffectivelyEmpty =
      form.value.items.length === 0 ||
      (form.value.items.length === 1 &&
        !form.value.items[0].description &&
        form.value.items[0].total === 0)

    if (isEffectivelyEmpty) {
      form.value.items = result.lineItems.map((item) => ({
        id: crypto.randomUUID(),
        description: item.description,
        category: Category.Other,
        quantity: item.quantity,
        unitPrice: item.unitPrice || item.totalPrice / (item.quantity || 1),
        total: item.totalPrice
      }))
      updates.push('Line Items')
    }
  }

  if (updates.length > 0) {
    toast.success(`OCR updated: ${updates.join(', ')}`)
  }

  if (conflicts.length > 0) {
    toast.warning(`OCR detected different values for: ${conflicts.join(', ')}`, {
      description: 'The manual values were kept.',
      duration: 5000
    })
  }

  if (updates.length === 0 && conflicts.length === 0) {
    toast.info('OCR finished but no usable data was found.')
  }
}

function handleReceiptError(message: string) {
  toast.error(message)
}

function removeReceipt() {
  if (receiptPreviewUrl.value) URL.revokeObjectURL(receiptPreviewUrl.value)
  receiptPreviewUrl.value = null
  receiptBlob.value = null
  receiptMetadata.value = null
  form.value.receiptImageId = undefined
}

async function handleSubmit() {
  // First save receipt if present and NOT already in DB (from draft)
  if (receiptBlob.value && receiptMetadata.value && !props.initialDraft) {
    const receiptResult = await store.uploadReceipt(receiptBlob.value, receiptMetadata.value)
    if (!receiptResult.success) {
      toast.error('Failed to upload receipt: ' + receiptResult.error.message)
      return
    }
  }

  const result = await store.createExpense({
    ...form.value,
    id: crypto.randomUUID(),
    userId: 'user-1', // Placeholder
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    location: form.value.location || undefined,
    items: form.value.items.length > 0 ? form.value.items : undefined
  })

  if (result.success) {
    toast.success('Expense saved successfully')

    // If started from a draft, delete the draft but KEEP the receipt image (already in DB)
    if (props.initialDraft) {
      await db.drafts.delete(props.initialDraft.id)
      await draftsStore.fetchDrafts()
    }

    emit('expense-saved', result.data)
  } else {
    toast.error(result.error.message)
  }
}
</script>

<template>
  <form @submit.prevent="handleSubmit" class="space-y-6">
    <div class="space-y-2">
      <div class="flex items-center justify-between">
        <Label>Receipt</Label>
        <OCRStatusIndicator :is-scanning="isScanning" :progress="progress" :status="ocrStatus" />
      </div>
      <div
        v-if="receiptPreviewUrl"
        class="relative rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden group"
      >
        <img :src="receiptPreviewUrl" alt="Receipt Preview" class="w-full h-48 object-cover" />
        <div
          class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
        >
          <Button type="button" variant="destructive" size="sm" @click="removeReceipt">
            <X class="h-4 w-4 mr-2" />
            Remove
          </Button>
        </div>
      </div>
      <CameraCapture v-else @capture="handleReceiptCapture" @error="handleReceiptError" />
    </div>

    <div class="space-y-2">
      <Label>{{ t('expenseForm.location') }}</Label>
      <div class="flex items-center gap-2">
        <div class="relative flex-grow">
          <MapPin class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            :value="
              form.location?.label ||
              (form.location
                ? `${form.location.latitude.toFixed(4)}, ${form.location.longitude.toFixed(4)}`
                : '')
            "
            readonly
            placeholder="Select location..."
            class="pl-10 cursor-pointer bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
            @click="isMapModalOpen = true"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          @click="isMapModalOpen = true"
          class="shrink-0"
        >
          <MapIcon class="h-4 w-4" />
        </Button>
      </div>
    </div>

    <LocationPickerModal
      :is-open="isMapModalOpen"
      :initial-location="form.location"
      @close="isMapModalOpen = false"
      @confirm="handleLocationConfirm"
    />

    <div class="space-y-2">
      <LedgerEntry v-model="form.items" />
    </div>

    <div class="space-y-2">
      <div class="flex items-center justify-between">
        <Label for="description">{{ t('expenseForm.description') }}</Label>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          @click="handleGenerateDescription"
          :disabled="!hasItems"
          title="Auto-generate description from items"
        >
          <Wand2 class="h-4 w-4 mr-2" />
          Auto-generate
        </Button>
      </div>
      <Input
        id="description"
        v-model="form.description"
        placeholder="e.g. Lunch with team"
        required
        class="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
      />
    </div>

    <div class="grid grid-cols-2 gap-4">
      <div class="space-y-2">
        <Label for="amount">{{ t('expenseForm.amount') }}</Label>
        <div class="relative">
          <Input
            id="amount"
            type="number"
            step="0.01"
            v-model.number="form.amount"
            required
            :readonly="hasItems"
            :class="[
              'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 pl-12',
              hasItems ? 'opacity-70 cursor-not-allowed' : ''
            ]"
          />
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium text-sm">
            {{ form.currency }}
          </span>
        </div>
      </div>

      <div class="space-y-2">
        <Label for="currency">{{ t('expenseForm.currency') }}</Label>
        <Select v-model="form.currency">
          <SelectTrigger class="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
            <SelectValue :placeholder="form.currency" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="code in currencyCodes" :key="code" :value="code">
              {{ code }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>

    <div class="space-y-2">
      <Label for="category">{{ t('expenseForm.category') }}</Label>
      <Select v-model="form.category">
        <SelectTrigger class="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
          <SelectValue placeholder="Select category" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in categoryItems" :key="item.value" :value="item.value">
            {{ item.label }}
          </SelectItem>
        </SelectContent>
      </Select>
    </div>

    <div class="space-y-2">
      <Label for="date">{{ t('expenseForm.date') }}</Label>
      <Input
        id="date"
        type="datetime-local"
        :value="form.date.slice(0, 16)"
        @input="
          (e: Event) => (form.date = new Date((e.target as HTMLInputElement).value).toISOString())
        "
        required
        class="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
      />
    </div>

    <Button type="submit" class="w-full h-12 text-lg font-semibold" :disabled="store.isLoading">
      <Loader2 v-if="store.isLoading" class="mr-2 h-4 w-4 animate-spin" />
      {{ t('expenseForm.save') }}
    </Button>
  </form>
</template>
