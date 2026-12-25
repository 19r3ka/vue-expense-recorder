<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { groupByDay } from '@/utils/groupByDay'
import { toBase, MissingRateError } from '@/utils/fx'
import type { RateV4 } from '@/schemas/expense.v4.schema'
import type { Expense } from '@/schemas/expense.schema'

type RecentExpense = Partial<Expense> & {
  occurred_on?: string
  amount_original?: number
  currency: string
  category: string
}
const props = withDefaults(
  defineProps<{ expenses?: RecentExpense[]; rates?: RateV4[]; initialMonth?: string }>(),
  { expenses: undefined, rates: () => [], initialMonth: () => new Date().toISOString().slice(0, 7) }
)
const month = ref(props.initialMonth)
const localRates = ref<RateV4[]>([...props.rates])
watch(
  () => props.rates,
  (r) => {
    localRates.value = [...r]
  }
)
const showRateForm = ref(false)
const rateCurrency = ref('EUR')
const rateDate = ref(`${month.value}-01`)
const rateValue = ref('')

const normalized = computed(() =>
  (props.expenses ?? []).map((e) => ({
    ...e,
    occurred_on: e.occurred_on ?? (e.date ? e.date.slice(0, 10) : '1970-01-01')
  }))
)

const filtered = computed(() =>
  normalized.value.filter(
    (e) => e.occurred_on.startsWith(month.value) && !(e as { deleted_at?: unknown }).deleted_at
  )
)
const groups = computed(() =>
  groupByDay(filtered.value as Array<{ occurred_on: string } & RecentExpense>)
)
const totals = computed(() => {
  let sum = 0
  for (const e of filtered.value) {
    if (typeof e.amount_original === 'number') {
      try {
        sum += toBase(e.amount_original, e.currency, e.occurred_on, localRates.value)
      } catch (err) {
        if (err instanceof MissingRateError) return { total: 0, missing: true }
        throw err
      }
    } else if (typeof e.amount === 'number') sum += e.amount
  }
  return { total: sum, missing: false }
})
const total = computed(() => totals.value.total)
const missingRate = computed(() => totals.value.missing)

function saveRate() {
  const val = Number(rateValue.value)
  if (!Number.isFinite(val)) return
  localRates.value = [
    ...localRates.value.filter(
      (r) => !(r.currency === rateCurrency.value && r.date === rateDate.value)
    ),
    {
      currency: rateCurrency.value.toUpperCase(),
      date: rateDate.value,
      rate_micro: Math.round(val),
      updated_at: new Date().toISOString()
    }
  ]
  showRateForm.value = false
  rateValue.value = ''
}
</script>

<template>
  <div class="p-4 space-y-3">
    <h1>Recent</h1>
    <input v-model="month" type="month" aria-label="Month" />
    <p>Total: {{ total }}</p>
    <div v-if="missingRate" class="missing-rate">
      <p>Missing exchange rate</p>
      <button type="button" @click="showRateForm = true">Add rate</button>
    </div>
    <div v-if="showRateForm" class="rate-form">
      <input v-model="rateCurrency" aria-label="Rate currency" />
      <input v-model="rateDate" aria-label="Rate date" />
      <input v-model="rateValue" aria-label="Rate value" />
      <button type="button" @click="saveRate">Save rate</button>
    </div>
    <p v-if="filtered.length === 0">No expenses this month</p>
    <div v-for="group in groups" :key="group.day" class="day-group">
      <h2>{{ group.day }}</h2>
      <ul>
        <li v-for="(item, idx) in group.items" :key="idx">{{ item.category }}</li>
      </ul>
    </div>
  </div>
</template>
