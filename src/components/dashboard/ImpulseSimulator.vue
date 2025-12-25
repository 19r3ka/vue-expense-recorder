<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  Dialog,
  DialogPanel,
  DialogTitle,
  TransitionChild,
  TransitionRoot,
  Listbox,
  ListboxButton,
  ListboxOptions,
  ListboxOption
} from '@headlessui/vue'
import { Check, ChevronsUpDown, Zap, X } from 'lucide-vue-next'
import { Category } from '@/data/categories'
import { toCamelCase } from '@/utils/stringUtils'
import { useDashboardAnalytics } from '@/composables/useDashboardAnalytics'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useI18n } from 'vue-i18n'

defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const { t } = useI18n()
const { simulateExpense } = useDashboardAnalytics()

const amount = ref<number>(0)
const selectedCategory = ref<Category>(Category.Other)
const categories = Object.values(Category)

const simulation = computed(() => {
  if (amount.value <= 0) return null
  return simulateExpense(amount.value, selectedCategory.value)
})

const getGradeColor = (g: string) => {
  if (g.startsWith('A')) return 'text-green-500'
  if (g.startsWith('B')) return 'text-blue-500'
  if (g.startsWith('C')) return 'text-yellow-500'
  return 'text-red-500'
}

function close() {
  amount.value = 0
  selectedCategory.value = Category.Other
  emit('close')
}
</script>

<template>
  <TransitionRoot as="template" :show="open">
    <Dialog as="div" class="relative z-[100]" @close="close">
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
                <button @click="close" class="p-2 text-slate-500 hover:text-white">
                  <X class="h-5 w-5" />
                </button>
              </div>

              <div class="space-y-6">
                <!-- Inputs -->
                <div class="grid grid-cols-12 gap-4">
                  <div class="col-span-7 space-y-1.5">
                    <label class="text-[10px] uppercase font-bold text-slate-500 font-mono"
                      >Amount</label
                    >
                    <div class="relative">
                      <Input
                        v-model.number="amount"
                        type="number"
                        class="bg-slate-950 border-slate-800 font-mono text-lg h-12 pl-8"
                        placeholder="0.00"
                      />
                      <span
                        class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600 font-mono"
                        >$</span
                      >
                    </div>
                  </div>

                  <div class="col-span-5 space-y-1.5">
                    <label class="text-[10px] uppercase font-bold text-slate-500 font-mono"
                      >Category</label
                    >
                    <Listbox v-model="selectedCategory">
                      <div class="relative">
                        <ListboxButton
                          class="relative w-full cursor-default rounded-md bg-slate-950 py-3 pl-3 pr-10 text-left border border-slate-800 focus:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-white/75 focus-visible:ring-offset-2 focus-visible:ring-offset-primary sm:text-sm h-12"
                        >
                          <span class="block truncate text-xs font-mono text-slate-300">
                            {{ t(`categories.${toCamelCase(selectedCategory)}`) }}
                          </span>
                          <span
                            class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2"
                          >
                            <ChevronsUpDown class="h-4 w-4 text-slate-500" aria-hidden="true" />
                          </span>
                        </ListboxButton>

                        <transition
                          leave-active-class="transition duration-100 ease-in"
                          leave-from-class="opacity-100"
                          leave-to-class="opacity-0"
                        >
                          <ListboxOptions
                            class="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-md bg-slate-800 py-1 text-base shadow-lg ring-1 ring-black/5 focus:outline-none sm:text-sm"
                          >
                            <ListboxOption
                              v-for="cat in categories"
                              v-slot="{ active, selected }"
                              :key="cat"
                              :value="cat"
                              as="template"
                            >
                              <li
                                :class="[
                                  active ? 'bg-slate-700 text-white' : 'text-slate-300',
                                  'relative cursor-default select-none py-2 pl-10 pr-4 text-xs'
                                ]"
                              >
                                <span
                                  :class="[
                                    selected ? 'font-medium' : 'font-normal',
                                    'block truncate'
                                  ]"
                                >
                                  {{ t(`categories.${toCamelCase(cat)}`) }}
                                </span>
                                <span
                                  v-if="selected"
                                  class="absolute inset-y-0 left-0 flex items-center pl-3 text-primary"
                                >
                                  <Check class="h-4 w-4" aria-hidden="true" />
                                </span>
                              </li>
                            </ListboxOption>
                          </ListboxOptions>
                        </transition>
                      </div>
                    </Listbox>
                  </div>
                </div>

                <!-- Projection Result -->
                <div class="p-6 rounded-2xl bg-slate-950 border border-slate-800 shadow-inner">
                  <div v-if="simulation" class="flex flex-col items-center text-center space-y-4">
                    <div class="flex items-center gap-8">
                      <div class="flex flex-col">
                        <span class="text-[8px] uppercase font-bold text-slate-500 mb-1"
                          >Current</span
                        >
                        <span class="text-3xl font-black font-mono text-slate-400 opacity-50">{{
                          simulation.baseGrade
                        }}</span>
                      </div>
                      <div class="flex items-center text-slate-700">
                        <ChevronsUpDown class="h-6 w-6 rotate-90" />
                      </div>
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
                        This purchase will reduce your Scrooge Index by
                        <span class="text-red-400 font-mono font-bold">{{
                          Math.abs(simulation.gradeDelta).toFixed(1)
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

                <div class="pt-2">
                  <Button
                    class="w-full h-14 text-sm font-bold uppercase tracking-widest rounded-xl"
                    @click="close"
                  >
                    Close Simulation
                  </Button>
                </div>
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </div>
    </Dialog>
  </TransitionRoot>
</template>
