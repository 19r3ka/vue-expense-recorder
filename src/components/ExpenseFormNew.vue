<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useExpensesStore } from '@/stores/expenses'
import { Category } from '@/data/categories'
import { currencyCodes, defaultCurrencyCode } from '@/data/currencies'
import { toCamelCase } from '@/utils/stringUtils'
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
import { Loader2, MapPin } from 'lucide-vue-next'
import { useGeolocationMap } from '@/composables/useGeolocationMap'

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
  location: null as { latitude: number; longitude: number; label: string } | null
})

const categoryItems = computed(() =>
  Object.keys(Category).map((category) => ({
    label: t(`categories.${toCamelCase(category)}`),
    value: category
  }))
)

async function handleLocate() {
  locate()
}

// Watch for position updates and geocode
import { watch } from 'vue'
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
    location: form.value.location || undefined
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
      <Label for="description">{{ t('expenseForm.description') }}</Label>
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
            class="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 pl-12"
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
