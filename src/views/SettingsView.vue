<script setup lang="ts">
import { ref } from 'vue'
import { Settings } from 'lucide-vue-next'
import { exportAll, importAll } from '@/utils/exportImport'

const importText = ref('')
const message = ref('')

async function handleExport() {
  try {
    const json = await exportAll()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'expense-export.json'
    a.click()
    URL.revokeObjectURL(url)
    message.value = 'Export succeeded'
  } catch {
    message.value = 'Export failed'
  }
}

async function handleImport() {
  try {
    await importAll(importText.value)
    message.value = 'Import succeeded'
  } catch {
    message.value = 'Import failed'
  }
}
</script>

<template>
  <div class="p-8 flex flex-col items-center justify-center min-h-[60vh] text-center gap-4">
    <div
      class="h-20 w-20 bg-slate-500/10 rounded-3xl flex items-center justify-center border border-slate-500/20"
    >
      <Settings class="h-10 w-10 text-slate-500" />
    </div>
    <h1 class="text-2xl font-bold text-white">Settings</h1>
    <button type="button" class="px-4 py-2 rounded bg-blue-600 text-white" @click="handleExport">
      Export
    </button>
    <textarea v-model="importText" aria-label="Export JSON" class="border p-2 text-black" />
    <button type="button" class="px-4 py-2 rounded bg-emerald-600 text-white" @click="handleImport">
      Import
    </button>
    <p v-if="message">{{ message }}</p>
  </div>
</template>
