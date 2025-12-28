<script setup lang="ts">
import { ref } from 'vue'
import { Dialog, DialogPanel, DialogTitle, TransitionChild, TransitionRoot } from '@headlessui/vue'
import { Sparkles, MapPin, ChevronRight, Check } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { currencyCodes } from '@/data/currencies'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits(['close'])
const settingsStore = useSettingsStore()

const step = ref(1)
const selectedCurrency = ref(settingsStore.defaultCurrency)
const locationStatus = ref<'idle' | 'requesting' | 'granted' | 'denied'>('idle')

async function requestLocation() {
  locationStatus.value = 'requesting'
  if ('geolocation' in navigator) {
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject)
      })
      settingsStore.setLastKnownLocation({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      })
      locationStatus.value = 'granted'
    } catch (e) {
      locationStatus.value = 'denied'
    }
  } else {
    locationStatus.value = 'denied'
  }
}

function handleFinish() {
  settingsStore.setDefaultCurrency(selectedCurrency.value)
  settingsStore.completeOnboarding()
  emit('close')
}
</script>

<template>
  <TransitionRoot as="template" :show="open">
    <Dialog as="div" class="relative z-[200]" @close="() => {}">
      <TransitionChild
        as="template"
        enter="ease-out duration-300"
        enter-from="opacity-0"
        enter-to="opacity-100"
        leave="ease-in duration-200"
        leave-from="opacity-100"
        leave-to="opacity-0"
      >
        <div class="fixed inset-0 bg-slate-950/90 backdrop-blur-sm transition-opacity" />
      </TransitionChild>

      <div class="fixed inset-0 z-10 overflow-y-auto">
        <div class="flex min-h-full items-center justify-center p-4 text-center">
          <TransitionChild
            as="template"
            enter="ease-out duration-300"
            enter-from="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
            enter-to="opacity-100 translate-y-0 sm:scale-100"
            leave="ease-in duration-200"
            leave-from="opacity-100 translate-y-0 sm:scale-100"
            leave-to="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
          >
            <DialogPanel
              class="relative transform overflow-hidden rounded-2xl bg-slate-900 border border-slate-800 px-4 pb-4 pt-5 text-left shadow-xl transition-all w-full max-w-sm"
            >
              <div class="text-center">
                <div
                  class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-500/10 mb-4"
                >
                  <Sparkles class="h-6 w-6 text-indigo-400" />
                </div>
                <DialogTitle as="h3" class="text-lg font-bold leading-6 text-white mb-2">
                  Welcome to Expense Recorder
                </DialogTitle>
                <p class="text-sm text-slate-400 mb-6">
                  Let's get you set up in less than a minute.
                </p>

                <!-- Step 1: Currency -->
                <div
                  v-if="step === 1"
                  class="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300"
                >
                  <div class="space-y-2 text-left">
                    <label class="text-xs font-bold text-slate-500 uppercase"
                      >Primary Currency</label
                    >
                    <Select v-model="selectedCurrency">
                      <SelectTrigger class="bg-slate-950 border-slate-800">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem v-for="code in currencyCodes" :key="code" :value="code">
                          {{ code }}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button class="w-full" @click="step = 2">
                    Next <ChevronRight class="ml-2 h-4 w-4" />
                  </Button>
                </div>

                <!-- Step 2: Location -->
                <div
                  v-if="step === 2"
                  class="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300"
                >
                  <div
                    class="p-4 rounded-xl bg-slate-950 border border-slate-800 text-left space-y-2"
                  >
                    <div class="flex items-center gap-2 text-slate-300">
                      <MapPin class="h-4 w-4" />
                      <span class="text-sm font-medium">Enable Location Services</span>
                    </div>
                    <p class="text-xs text-slate-500 leading-relaxed">
                      We use your location to automatically tag expenses and organize them on a map.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      class="w-full mt-2"
                      :disabled="locationStatus === 'granted'"
                      @click="requestLocation"
                    >
                      <span v-if="locationStatus === 'idle'">Enable Location</span>
                      <span v-else-if="locationStatus === 'requesting'">Requesting...</span>
                      <span
                        v-else-if="locationStatus === 'granted'"
                        class="text-emerald-500 flex items-center justify-center gap-1"
                      >
                        <Check class="h-3 w-3" /> Enabled
                      </span>
                      <span v-else class="text-rose-500">Denied (Check Settings)</span>
                    </Button>
                  </div>
                  <Button class="w-full" @click="handleFinish"> Get Started </Button>
                </div>
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </div>
    </Dialog>
  </TransitionRoot>
</template>
