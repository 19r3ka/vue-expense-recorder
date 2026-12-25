<script setup lang="ts">
import { ref } from 'vue'
import EntryRow from '@/components/batch/EntryRow.vue'
import { normalizeLocalDate, saveBatch, useDraftsStore, type BatchRow } from '@/stores/drafts'

const draftsStore = useDraftsStore()
const date = ref(normalizeLocalDate())
const rows = ref<BatchRow[]>([])
const message = ref('')

function addRow(row: BatchRow) {
  rows.value.push(row)
}
async function save() {
  try {
    const all = [...draftsStore.batchRows, ...rows.value]
    await saveBatch(all, date.value)
    rows.value = []
    draftsStore.clearBatchRows()
    message.value = 'Saved'
  } catch {
    message.value = 'Save failed'
  }
}
</script>

<template>
  <div class="p-4 space-y-3">
    <h1>Log Day</h1>
    <input v-model="date" type="date" aria-label="Log date" />
    <EntryRow :date="date" @save="addRow" />
    <p>Pending rows: {{ draftsStore.batchRows.length + rows.length }}</p>
    <button type="button" class="save-batch" @click="save">Save</button>
    <p v-if="message">{{ message }}</p>
  </div>
</template>
