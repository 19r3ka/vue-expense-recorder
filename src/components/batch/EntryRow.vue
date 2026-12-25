<script setup lang="ts">
import { ref } from 'vue'
import { CATEGORIES } from '@/data/categories'
import { toMinor } from '@/utils/money'
import { normalizeLocalDate, type BatchRow } from '@/stores/drafts'
import PlacePicker from '@/components/map/PlacePicker.vue'
import type { PlaceSelection } from '@/utils/resolvePlaceSelection'

const props = withDefaults(
  defineProps<{
    date?: string
    places?: Array<{ id: string; name: string }>
    suggestion?: string | null
  }>(),
  { date: undefined, places: () => [] }
)
const emit = defineEmits<{ save: [BatchRow] }>()
const amountText = ref('')
const currency = ref('XOF')
const category = ref('Other')
const note = ref('')
const place = ref<PlaceSelection | null>(null)
const error = ref('')

function onPlace(value: PlaceSelection) {
  place.value = value
}
function submit() {
  const value = Number(amountText.value.replace(',', '.'))
  if (!Number.isFinite(value) || value <= 0) {
    error.value = 'Invalid amount'
    return
  }
  error.value = ''
  let amount_original: number
  try {
    amount_original = toMinor(value, currency.value)
  } catch {
    error.value = 'Invalid currency'
    return
  }
  emit('save', {
    amount_original,
    currency: currency.value,
    category: category.value,
    occurred_on: props.date ?? normalizeLocalDate(),
    note: note.value.trim() || null,
    place_id: place.value && 'place_id' in place.value ? place.value.place_id : null,
    place_label_override:
      place.value && 'place_label_override' in place.value
        ? place.value.place_label_override
        : null,
    location: null
  })
}
</script>

<template>
  <div class="entry-row space-y-1">
    <input v-model="amountText" aria-label="Amount" inputmode="decimal" placeholder="Amount" />
    <input v-model="currency" aria-label="Currency" />
    <button v-if="suggestion" type="button" class="suggestion-chip" @click="category = suggestion">
      {{ suggestion }}
    </button>
    <div class="chips">
      <button
        v-for="cat in CATEGORIES"
        :key="cat"
        type="button"
        :aria-pressed="category === cat"
        @click="category = cat"
      >
        {{ cat }}
      </button>
    </div>
    <PlacePicker :places="props.places" @update:model-value="onPlace" />
    <input v-model="note" aria-label="Note" placeholder="Note" />
    <button type="button" class="add-row" @click="submit">Add row</button>
    <p v-if="error" class="error">{{ error }}</p>
  </div>
</template>
