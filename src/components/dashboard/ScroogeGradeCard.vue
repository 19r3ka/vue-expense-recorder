<script setup lang="ts">
import { computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useBudgetsStore } from '@/stores/budgets'
import { useRouter } from 'vue-router'

const props = defineProps<{
  grade: string
  score: number
  velocity: number
  discipline: number
  quality: number
}>()

const budgetStore = useBudgetsStore()
const router = useRouter()

const hasGlobalBudget = computed(() => budgetStore.budgets.some((b) => b.categoryId === null))

const gradeColorClass = computed(() => {
  if (!hasGlobalBudget.value) return 'text-muted-foreground'
  if (props.grade.startsWith('A')) return 'text-green-500'
  if (props.grade.startsWith('B')) return 'text-blue-500'
  if (props.grade.startsWith('C')) return 'text-yellow-500'
  return 'text-red-500'
})

const goToBudgets = () => router.push('/budget')
</script>

<template>
  <Card class="overflow-hidden border-none shadow-lg bg-slate-900/50 backdrop-blur-md">
    <CardHeader class="pb-2 pt-4">
      <CardTitle class="text-[10px] uppercase tracking-widest text-slate-400 font-mono">
        Financial Vitality
      </CardTitle>
    </CardHeader>
    <CardContent>
      <div class="flex items-center justify-between">
        <div class="flex flex-col">
          <span
            class="text-6xl font-black font-mono leading-none tracking-tighter transition-colors duration-500"
            :class="gradeColorClass"
          >
            {{ hasGlobalBudget ? grade : 'N/A' }}
          </span>
          <span class="text-[10px] font-mono text-slate-500 mt-1 uppercase">
            {{ hasGlobalBudget ? `Score: ${score.toFixed(1)}` : 'No Budget Set' }}
          </span>
        </div>

        <div v-if="hasGlobalBudget" class="grid grid-cols-1 gap-1 min-w-[80px]">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[8px] font-mono text-slate-500 uppercase">VEL</span>
            <div class="h-1 w-12 bg-slate-800 rounded-full overflow-hidden">
              <div class="h-full bg-blue-500" :style="{ width: `${velocity}%` }"></div>
            </div>
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-[8px] font-mono text-slate-500 uppercase">DIS</span>
            <div class="h-1 w-12 bg-slate-800 rounded-full overflow-hidden">
              <div class="h-full bg-purple-500" :style="{ width: `${discipline}%` }"></div>
            </div>
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-[8px] font-mono text-slate-500 uppercase">QUAL</span>
            <div class="h-1 w-12 bg-slate-800 rounded-full overflow-hidden">
              <div class="h-full bg-green-500" :style="{ width: `${quality}%` }"></div>
            </div>
          </div>
        </div>

        <div v-else class="flex flex-col items-end">
          <Button
            variant="outline"
            size="sm"
            class="h-7 text-[9px] font-bold uppercase border-slate-700 hover:bg-slate-800 text-slate-300"
            @click="goToBudgets"
          >
            Initialize Ledger
          </Button>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
