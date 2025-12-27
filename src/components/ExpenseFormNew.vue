<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useExpensesStore } from '@/stores/expenses'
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
import { Loader2, MapPin, Wand2, Map as MapIcon } from 'lucide-vue-next'
import LocationPickerModal from '@/components/map/LocationPickerModal.vue'
import type { GeoLocation } from '@/types/location'

import { calculateExpenseTotal } from '@/stores/expenses'
import type { ExpenseItem } from '@/schemas/expense.schema'
import { watch } from 'vue'
import LedgerEntry from '@/components/ledger/LedgerEntry.vue'
import { useAutoCategorization } from '@/composables/useAutoCategorization'

const emit = defineEmits(['expense-saved'])
const { t } = useI18n()
const store = useExpensesStore()
const { deriveMainCategory } = useAutoCategorization()

const form = ref({
  description: '',
  category: '',
  amount: 0,
  currency: defaultCurrencyCode,
  date: new Date().toISOString(),
  location: null as GeoLocation | null,
  items: [] as ExpenseItem[]
})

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
      form.value.amount = calculateExpenseTotal(newItems)
      form.value.category = deriveMainCategory(newItems)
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

  if (form.value.description && form.value.description !== description) {
    // Ideally use a dialog, but for now simple overwrite or append?
    // Spec says "unless explicitly requested". The button IS the request.
    // Just overwrite.
    form.value.description = description
    toast.success('Description updated')
  } else {
    form.value.description = description
  }
}

function handleLocationConfirm(location: GeoLocation) {
  form.value.location = location
}

async function handleSubmit() {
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
    emit('expense-saved', result.data)
  } else {
    toast.error(result.error.message)
  }
}
</script>

<template>
  <form @submit.prevent="handleSubmit" class="space-y-6">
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
