<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Dialog, DialogPanel, DialogTitle, TransitionChild, TransitionRoot } from '@headlessui/vue'
import { getCategoryLabel } from '@/utils/categoryLabel'
import { Zap, X, ChevronRight } from 'lucide-vue-next'
import { Category } from '@/data/categories'
import { useAnalyticsStore } from '@/stores/analytics'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'

defineProps<{
  open: boolean
}>()

const emit = defineEmits(['close'])

const { t } = useI18n()
const analyticsStore = useAnalyticsStore()

const amount = ref<number | undefined>(undefined)
const selectedCategory = ref<Category | 'All'>('All')

const simulation = computed(() => {
  if (!amount.value || amount.value <= 0) return null
  return analyticsStore.simulateImpulse(amount.value, selectedCategory.value)
})

const getGradeColor = (grade: string) => {
  if (grade.startsWith('A')) return 'text-emerald-500'
  if (grade.startsWith('B')) return 'text-blue-500'
  if (grade.startsWith('C')) return 'text-amber-500'
  return 'text-rose-500'
}

function handleClose() {
  amount.value = undefined
  emit('close')
}
</script>

<template>
  <TransitionRoot as="template" :show="open">
    <Dialog as="div" class="relative z-[100]" @close="handleClose">
      <TransitionChild
        as="template"
        enter="ease-out duration-300"
        enter-from="opacity-0"
        enter-to="opacity-100"
        leave="ease-in duration-200"
        leave-from="opacity-100"
        leave-to="opacity-0"
      >
        <div class="fixed inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity" />
      </TransitionChild>

      <div class="fixed inset-0 z-10 overflow-y-auto">
        <div
          class="flex min-h-full items-end justify-center p-0 text-center sm:items-center sm:p-4"
        >
          <TransitionChild
            as="template"
            enter="ease-out duration-300"
            enter-from="translate-y-full opacity-0 sm:scale-95"
            enter-to="translate-y-0 opacity-100 sm:scale-100"
            leave="ease-in duration-200"
            leave-from="translate-y-0 opacity-100 sm:scale-100"
            leave-to="translate-y-full opacity-0 sm:scale-95"
          >
            <DialogPanel
              class="relative transform overflow-hidden rounded-t-3xl sm:rounded-2xl bg-slate-900 border-t border-slate-800 px-4 pb-12 pt-5 text-left shadow-xl transition-all w-full max-w-lg"
            >
              <div class="flex items-center justify-between mb-6">
                <div class="flex items-center gap-2">
                  <div class="p-2 rounded-lg bg-amber-500/10 text-amber-500">
                    <Zap class="h-5 w-5 fill-current" />
                  </div>
                  <DialogTitle
                    as="h3"
                    class="text-sm font-bold font-mono uppercase tracking-tight text-white"
                  >
                    Impulse Simulator
                  </DialogTitle>
                </div>
                <button @click="handleClose" class="p-2 text-slate-500 hover:text-white">
                  <X class="h-5 w-5" />
                </button>
              </div>

              <div class="space-y-6">
                <div class="grid grid-cols-2 gap-4">
                  <div class="space-y-1.5">
                    <label class="text-[10px] uppercase font-bold text-slate-500 font-mono"
                      >Amount</label
                    >
                    <Input
                      v-model.number="amount"
                      type="number"
                      placeholder="0.00"
                      class="bg-slate-950 border-slate-800 font-mono"
                    />
                  </div>
                  <div class="space-y-1.5">
                    <label class="text-[10px] uppercase font-bold text-slate-500 font-mono"
                      >Category</label
                    >
                    <Select v-model="selectedCategory">
                      <SelectTrigger class="bg-slate-950 border-slate-800 font-mono h-10">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="All">All categories</SelectItem>
                        <SelectItem v-for="cat in Object.values(Category)" :key="cat" :value="cat">
                          {{ getCategoryLabel(cat, t) }}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <!-- Simulation Result -->
                <div class="p-6 rounded-2xl bg-slate-950 border border-slate-800 shadow-inner">
                  <div v-if="simulation" class="flex flex-col items-center text-center space-y-4">
                    <div class="flex items-center gap-8">
                      <div class="flex flex-col">
                        <span class="text-[8px] uppercase font-bold text-slate-500 mb-1"
                          >Current</span
                        >
                        <span class="text-3xl font-black font-mono text-slate-400 opacity-50">{{
                          simulation.originalGrade
                        }}</span>
                      </div>
                      <ChevronRight class="h-6 w-6 text-slate-700" />
                      <div class="flex flex-col">
                        <span class="text-[8px] uppercase font-bold text-primary mb-1"
                          >Projected</span
                        >
                        <span
                          class="text-5xl font-black font-mono animate-in zoom-in duration-300"
                          :class="getGradeColor(simulation.projectedGrade)"
                        >
                          {{ simulation.projectedGrade }}
                        </span>
                      </div>
                    </div>

                    <div class="pt-2">
                      <p class="text-xs text-slate-400 max-w-[200px] leading-relaxed">
                        This purchase will impact your Scrooge Index by
                        <span class="text-rose-400 font-mono font-bold">{{
                          simulation.delta.toFixed(1)
                        }}</span>
                        points.
                      </p>
                    </div>
                  </div>

                  <div
                    v-else
                    class="h-[120px] flex flex-col items-center justify-center text-slate-600 gap-2"
                  >
                    <Zap class="h-8 w-8 opacity-20" />
                    <span class="text-[10px] uppercase font-bold tracking-widest font-mono"
                      >Input potential spend</span
                    >
                  </div>
                </div>

                <Button
                  class="w-full h-14 text-sm font-bold uppercase tracking-widest rounded-xl"
                  @click="handleClose"
                >
                  Done
                </Button>
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </div>
    </Dialog>
  </TransitionRoot>
</template>
