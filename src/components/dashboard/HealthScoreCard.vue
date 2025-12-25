<script setup lang="ts">
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
// I'll implement simple bars.

defineProps<{
  score: number
  grade: string
  velocity: number
  discipline: number
  quality: number
}>()

const getGradeColor = (g: string) => {
  if (g.startsWith('A')) return 'text-green-600'
  if (g.startsWith('B')) return 'text-blue-600'
  if (g.startsWith('C')) return 'text-yellow-600'
  return 'text-red-600'
}
</script>

<template>
  <Card>
    <CardHeader class="flex flex-row items-center justify-between pb-2">
      <CardTitle class="text-sm font-medium text-muted-foreground"> Scrooge Index </CardTitle>
      <span class="text-2xl font-bold font-mono" :class="getGradeColor(grade)">
        {{ grade }}
      </span>
    </CardHeader>
    <CardContent class="space-y-3">
      <!-- Total Score -->
      <div class="flex items-end justify-between text-xs">
        <span>Total Score</span>
        <span class="font-mono">{{ score.toFixed(1) }}</span>
      </div>

      <!-- Velocity -->
      <div class="space-y-1">
        <div class="flex justify-between text-xs">
          <span>Velocity</span>
          <span class="text-muted-foreground">{{ velocity.toFixed(0) }}%</span>
        </div>
        <div class="h-2 w-full bg-secondary rounded-full overflow-hidden">
          <div
            class="h-full bg-blue-500 transition-all duration-500"
            :style="{ width: `${Math.min(100, velocity)}%` }"
          ></div>
        </div>
      </div>

      <!-- Discipline -->
      <div class="space-y-1">
        <div class="flex justify-between text-xs">
          <span>Discipline</span>
          <span class="text-muted-foreground">{{ discipline.toFixed(0) }}%</span>
        </div>
        <div class="h-2 w-full bg-secondary rounded-full overflow-hidden">
          <div
            class="h-full bg-purple-500 transition-all duration-500"
            :style="{ width: `${Math.min(100, discipline)}%` }"
          ></div>
        </div>
      </div>

      <!-- Quality -->
      <div class="space-y-1">
        <div class="flex justify-between text-xs">
          <span>Quality</span>
          <span class="text-muted-foreground">{{ quality.toFixed(0) }}%</span>
        </div>
        <div class="h-2 w-full bg-secondary rounded-full overflow-hidden">
          <div
            class="h-full bg-green-500 transition-all duration-500"
            :style="{ width: `${Math.min(100, quality)}%` }"
          ></div>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
