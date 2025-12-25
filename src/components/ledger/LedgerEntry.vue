<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  Combobox,
  ComboboxInput,
  ComboboxButton,
  ComboboxOptions,
  ComboboxOption,
  TransitionRoot
} from '@headlessui/vue'
import { Check, ChevronsUpDown, Plus, Trash2 } from 'lucide-vue-next'
import { Category } from '@/data/categories'
import { toCamelCase } from '@/utils/stringUtils'
import { useI18n } from 'vue-i18n'
import type { ExpenseItem } from '@/schemas/expense.schema'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAutoCategorization } from '@/composables/useAutoCategorization'

const props = defineProps<{
  modelValue: ExpenseItem[]
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: ExpenseItem[]): void
}>()

const { t } = useI18n()
const { predictCategory } = useAutoCategorization()

// Local copy for mutation, synced via watch
const items = ref<ExpenseItem[]>([])

watch(
  () => props.modelValue,
  (newVal) => {
    items.value = newVal
  },
  { immediate: true, deep: true }
)

watch(
  items,
  (newVal) => {
    emit('update:modelValue', newVal)
  },
  { deep: true }
)

const categories = Object.values(Category)
const query = ref('')

const filteredCategories = computed(() =>
  query.value === ''
    ? categories
    : categories.filter((category) => category.toLowerCase().includes(query.value.toLowerCase()))
)

function addItem() {
  items.value.push({
    id: crypto.randomUUID(),
    description: '',
    category: Category.Other, // Default
    quantity: 1,
    unitPrice: 0,
    total: 0
  })
}

function removeItem(index: number) {
  items.value.splice(index, 1)
}

function updateItemTotal(item: ExpenseItem) {
  item.total = Number((item.quantity * item.unitPrice).toFixed(2))
}

function handleDescriptionBlur(item: ExpenseItem) {
  // Only predict if category is default 'Other' or empty, to avoid overwriting user choice
  // Or maybe always predict? "Auto-selected as category".
  // Let's safe-guard: if it's 'Other', overwrite.
  if (item.category === Category.Other || !item.category) {
    const suggestion = predictCategory(item.description)
    if (suggestion) {
      item.category = suggestion
    }
  }
}

// Category Display Helper
const getCategoryLabel = (cat: string) => t(`categories.${toCamelCase(cat)}`)

const itemsTotal = computed(() => items.value.reduce((sum, item) => sum + item.total, 0))
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <h3
        class="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
      >
        Itemized Breakdown
      </h3>
      <Button type="button" variant="outline" size="sm" @click="addItem">
        <Plus class="h-4 w-4 mr-2" />
        Add Item
      </Button>
    </div>

    <div class="border rounded-md divide-y bg-card">
      <!-- Header -->
      <div
        class="grid grid-cols-12 gap-2 p-3 bg-muted/50 text-xs font-medium text-muted-foreground"
      >
        <div class="col-span-4">Description</div>
        <div class="col-span-3">Category</div>
        <div class="col-span-1 text-right">Qty</div>
        <div class="col-span-2 text-right">Price</div>
        <div class="col-span-2 text-right">Total</div>
      </div>

      <!-- Rows -->
      <div v-if="items.length === 0" class="p-8 text-center text-sm text-muted-foreground">
        No items added. Start by adding an item.
      </div>

      <div
        v-for="(item, index) in items"
        :key="item.id"
        class="group grid grid-cols-12 gap-2 p-2 items-start hover:bg-muted/20 transition-colors"
      >
        <!-- Description -->
        <div class="col-span-4">
          <Input
            v-model="item.description"
            placeholder="Item name"
            class="h-8 font-mono text-xs"
            @blur="handleDescriptionBlur(item)"
          />
        </div>

        <!-- Category (Headless UI Combobox) -->
        <div class="col-span-3 relative">
          <Combobox v-model="item.category" nullable>
            <div class="relative mt-0">
              <div
                class="relative w-full cursor-default overflow-hidden rounded-md border border-input bg-background text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:text-sm h-8"
              >
                <ComboboxInput
                  class="w-full border-none py-1.5 pl-3 pr-10 text-xs leading-5 text-foreground bg-transparent focus:ring-0 font-mono"
                  :displayValue="(cat) => (cat ? getCategoryLabel(cat as string) : '')"
                  @change="query = $event.target.value"
                />
                <ComboboxButton class="absolute inset-y-0 right-0 flex items-center pr-2">
                  <ChevronsUpDown class="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                </ComboboxButton>
              </div>
              <TransitionRoot
                leave="transition ease-in duration-100"
                leaveFrom="opacity-100"
                leaveTo="opacity-0"
                @after-leave="query = ''"
              >
                <ComboboxOptions
                  class="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-md bg-popover py-1 text-base shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none sm:text-sm"
                >
                  <div
                    v-if="filteredCategories.length === 0 && query !== ''"
                    class="relative cursor-default select-none py-2 px-4 text-muted-foreground"
                  >
                    Nothing found.
                  </div>

                  <ComboboxOption
                    v-for="category in filteredCategories"
                    as="template"
                    :key="category"
                    :value="category"
                    v-slot="{ selected, active }"
                  >
                    <li
                      class="relative cursor-default select-none py-2 pl-10 pr-4 text-xs"
                      :class="{
                        'bg-accent text-accent-foreground': active,
                        'text-popover-foreground': !active
                      }"
                    >
                      <span
                        class="block truncate"
                        :class="{ 'font-medium': selected, 'font-normal': !selected }"
                      >
                        {{ getCategoryLabel(category) }}
                      </span>
                      <span
                        v-if="selected"
                        class="absolute inset-y-0 left-0 flex items-center pl-3 text-primary"
                      >
                        <Check class="h-3 w-3" aria-hidden="true" />
                      </span>
                    </li>
                  </ComboboxOption>
                </ComboboxOptions>
              </TransitionRoot>
            </div>
          </Combobox>
        </div>

        <!-- Qty -->
        <div class="col-span-1">
          <Input
            type="number"
            v-model.number="item.quantity"
            min="0"
            step="0.1"
            class="h-8 font-mono text-xs text-right tabular-nums"
            @input="updateItemTotal(item)"
          />
        </div>

        <!-- Price -->
        <div class="col-span-2">
          <Input
            type="number"
            v-model.number="item.unitPrice"
            min="0"
            step="0.01"
            class="h-8 font-mono text-xs text-right tabular-nums"
            @input="updateItemTotal(item)"
          />
        </div>

        <!-- Total + Actions -->
        <div class="col-span-2 flex items-center gap-1 pl-1">
          <span class="flex-grow text-xs font-mono text-right tabular-nums truncate block">
            {{ item.total.toFixed(2) }}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            class="h-8 w-8 hover:bg-destructive/10 hover:text-destructive shrink-0"
            @click="removeItem(index)"
          >
            <Trash2 class="h-3 w-3" />
          </Button>
        </div>
      </div>

      <!-- Footer -->
      <div
        v-if="items.length > 0"
        class="p-3 bg-muted/50 flex justify-end items-center gap-4 text-xs font-medium"
      >
        <span class="text-muted-foreground">Total:</span>
        <span class="font-mono tabular-nums text-sm">{{ itemsTotal.toFixed(2) }}</span>
      </div>
    </div>
  </div>
</template>
