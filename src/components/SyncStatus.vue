<script setup lang="ts">
import { useSyncStore } from '@/stores/sync'

const store = useSyncStore()
</script>

<template>
  <div class="sync-status" :data-status="store.status">
    <p v-if="store.status === 'pending'">Sync pending: {{ store.pending }}</p>
    <p v-else-if="store.status === 'failed'">
      Sync failed: {{ store.lastError || `${store.failed} failed` }}
    </p>
    <p v-else-if="store.status === 'success'">Last sync: {{ store.lastSuccessAt }}</p>
    <p v-else>Sync idle</p>
  </div>
</template>
