<script setup lang="ts">
import { type FunctionalComponent } from 'vue'
import { Button } from '@/components/ui/button'

defineProps<{
  icon?: FunctionalComponent
  title: string
  description?: string
  actionLabel?: string
}>()

defineEmits(['action'])
</script>

<template>
  <div class="flex flex-col items-center justify-center py-12 px-4 text-center">
    <div
      v-if="icon"
      class="mb-4 p-4 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
    >
      <component :is="icon" class="h-8 w-8" />
    </div>
    <h3 class="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-2">
      {{ title }}
    </h3>
    <p v-if="description" class="text-xs text-slate-500 max-w-[250px] mb-6 leading-relaxed">
      {{ description }}
    </p>
    <Button v-if="actionLabel" @click="$emit('action')" size="sm" variant="outline">
      {{ actionLabel }}
    </Button>
  </div>
</template>
