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
import { Loader2, MapPin, Plus, Trash2, Wand2 } from 'lucide-vue-next'
import { useGeolocationMap } from '@/composables/useGeolocationMap'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import { calculateExpenseTotal } from '@/stores/expenses'
import type { ExpenseItem } from '@/schemas/expense.schema'
import { watch } from 'vue'

const emit = defineEmits(['expense-saved'])
const { t } = useI18n()
const store = useExpensesStore()
const { locate, isLocating, currentPosition, reverseGeocode } = useGeolocationMap()

const form = ref({
  description: '',
  category: '',
  amount: 0,
  currency: defaultCurrencyCode,
  date: new Date().toISOString(),
  location: null as { latitude: number; longitude: number; label: string } | null,
  items: [] as ExpenseItem[]
})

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
      newItems.forEach((item) => {
        item.total = Number((item.quantity * item.unitPrice).toFixed(2))
      })
      form.value.amount = calculateExpenseTotal(newItems)
    }
  },
  { deep: true }
)

function addItem() {
  form.value.items.push({
    id: crypto.randomUUID(),
    name: '',
    quantity: 1,
    unitPrice: 0,
    total: 0
  })
}

function removeItem(index: number) {
  form.value.items.splice(index, 1)
}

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

async function handleLocate() {
  locate()
}

// Watch for position updates and geocode
watch(currentPosition, async (newPos) => {
  if (newPos) {
    const label = await reverseGeocode(newPos.latitude, newPos.longitude)
    form.value.location = {
      ...newPos,
      label
    }
  }
})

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
        <Button
          type="button"
          variant="outline"
          @click="handleLocate"
          :disabled="isLocating"
          class="flex-grow justify-start"
        >
          <Loader2 v-if="isLocating" class="mr-2 h-4 w-4 animate-spin" />
          <MapPin v-else class="mr-2 h-4 w-4" />
          {{ form.location?.label || 'Capture Location' }}
        </Button>
      </div>
      <p v-if="form.location" class="text-xs text-slate-500">
        {{ form.location.latitude.toFixed(4) }}, {{ form.location.longitude.toFixed(4) }}
      </p>
    </div>

    <div class="space-y-2">
      <div class="flex items-center justify-between">
        <Label>Items (Optional)</Label>
        <Button type="button" variant="secondary" size="sm" @click="addItem">
          <Plus class="h-4 w-4 mr-2" />
          Add Item
        </Button>
      </div>

      <div v-if="hasItems" class="border rounded-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead class="w-[40%]">Item</TableHead>
              <TableHead class="w-[20%]">Qty</TableHead>
              <TableHead class="w-[25%]">Price</TableHead>
              <TableHead class="w-[15%]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="(item, index) in form.items" :key="item.id">
              <TableCell>
                <Input v-model="item.name" placeholder="Item name" class="h-8" required />
              </TableCell>
              <TableCell>
                <Input type="number" v-model.number="item.quantity" :min="0" class="h-8" required />
              </TableCell>
              <TableCell>
                <Input
                  type="number"
                  v-model.number="item.unitPrice"
                  :min="0"
                  step="0.01"
                  class="h-8"
                  required
                />
              </TableCell>
              <TableCell>
                <Button type="button" variant="ghost" size="icon" @click="removeItem(index)">
                  <Trash2 class="h-4 w-4 text-destructive" />
                </Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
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
