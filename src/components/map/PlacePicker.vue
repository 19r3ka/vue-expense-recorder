<script setup lang="ts">
import { ref } from 'vue'
import { resolvePlaceSelection, type PlaceSelection } from '@/utils/resolvePlaceSelection'

interface PickPlace {
  id: string
  name: string
  lat?: number | null
  lng?: number | null
}
const props = withDefaults(defineProps<{ places?: PickPlace[]; allowPin?: boolean }>(), {
  places: () => [],
  allowPin: false
})
const emit = defineEmits<{ 'update:modelValue': [PlaceSelection] }>()
const text = ref('')

function pickChip(place: PickPlace) {
  emit('update:modelValue', resolvePlaceSelection({ place_id: place.id }))
}
function submitText() {
  if (!text.value.trim()) return
  emit('update:modelValue', resolvePlaceSelection({ place_label_override: text.value }))
}
function pickPin() {
  submitText()
}
</script>

<template>
  <div class="place-picker space-y-2">
    <div v-if="props.places.length" class="flex flex-wrap gap-2">
      <button v-for="place in props.places" :key="place.id" type="button" @click="pickChip(place)">
        {{ place.name }}
      </button>
    </div>
    <input
      v-model="text"
      aria-label="Place label"
      placeholder="Free-text place"
      @keyup.enter="submitText"
    />
    <button type="button" @click="submitText">Use place</button>
    <button v-if="props.allowPin" type="button" @click="pickPin">Use pin</button>
  </div>
</template>
