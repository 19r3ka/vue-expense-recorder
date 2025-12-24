<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { Toaster } from '@/components/ui/sonner'
import NewExpenseForm from '@/components/ExpenseFormNew.vue'
import ExpensesList from '@/components/ExpensesList.vue'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-vue-next'
import { useExpensesStore } from '@/stores/expenses'
import { formatCurrency } from '@/utils/formatters'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const store = useExpensesStore()
const isAddingExpense = ref(false)

const totalAmount = computed(() => {
  return store.expenses.reduce((acc, curr) => acc + curr.amount, 0)
})

const currency = computed(() => {
  return store.expenses[0]?.currency || 'USD'
})

onMounted(() => {
  store.fetchExpenses()
})
</script>

<template>
  <div
    class="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-50"
  >
    <header
      class="sticky top-0 z-40 w-full border-b bg-white/80 backdrop-blur-md dark:bg-slate-900/80"
    >
      <div class="container flex h-16 items-center justify-between">
        <div class="flex items-center gap-3">
          <div
            class="h-10 w-10 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20"
          >
            <span class="text-primary-foreground font-black text-xl leading-none">$</span>
          </div>
          <div>
            <h1 class="text-lg font-bold tracking-tight leading-none">Scrooge</h1>
            <p class="text-[10px] text-slate-500 font-medium uppercase tracking-widest mt-1">
              Expense Tracker
            </p>
          </div>
        </div>

        <nav class="flex items-center gap-4">
          <Button
            class="rounded-full shadow-lg shadow-primary/20 px-6"
            @click="isAddingExpense = true"
          >
            <Plus class="mr-2 h-4 w-4" />
            Add New
          </Button>
        </nav>
      </div>
    </header>

    <main class="container py-8 max-w-4xl mx-auto px-4">
      <div
        v-if="isAddingExpense"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/20 backdrop-blur-md transition-all"
      >
        <Card class="w-full max-w-lg shadow-2xl border-none">
          <CardHeader class="pb-2">
            <CardTitle class="text-2xl font-bold">New Expense</CardTitle>
            <CardDescription>Keep track of your spending habits.</CardDescription>
          </CardHeader>
          <CardContent class="pt-4">
            <NewExpenseForm @expense-saved="isAddingExpense = false" />
            <Button
              variant="ghost"
              class="w-full mt-2 text-slate-500"
              @click="isAddingExpense = false"
              >Cancel</Button
            >
          </CardContent>
        </Card>
      </div>

      <div class="space-y-10">
        <!-- Summary Section -->
        <section v-if="store.expenses.length > 0" class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card
            class="md:col-span-2 bg-primary text-primary-foreground border-none overflow-hidden relative"
          >
            <div
              class="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-3xl"
            ></div>
            <CardHeader class="pb-2">
              <CardDescription class="text-primary-foreground/70">Total Spending</CardDescription>
              <CardTitle class="text-4xl md:text-5xl font-black">
                {{ formatCurrency(totalAmount, currency) }}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p class="text-sm text-primary-foreground/60">
                Based on {{ store.expenses.length }} transactions
              </p>
            </CardContent>
          </Card>

          <Card
            class="bg-white dark:bg-slate-900 border-none shadow-sm flex flex-col justify-center items-center text-center p-6"
          >
            <div
              class="h-12 w-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-3"
            >
              <Plus class="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
            <p class="text-sm font-medium text-slate-500">Quick Record</p>
            <p class="text-xs text-slate-400 mt-1">Tap the plus button above to add quickly</p>
          </Card>
        </section>

        <section>
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-2xl font-semibold tracking-tight">Recent Expenses</h2>
          </div>
          <Suspense>
            <ExpensesList />
            <template #fallback>
              <div class="space-y-4">
                <div
                  v-for="i in 3"
                  :key="i"
                  class="h-24 w-full bg-slate-100 dark:bg-slate-800 animate-pulse rounded-xl"
                ></div>
              </div>
            </template>
          </Suspense>
        </section>
      </div>
    </main>

    <Toaster />
  </div>
</template>

<style>
/* Global scrollbar styling */
::-webkit-scrollbar {
  width: 8px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  @apply bg-slate-200 dark:bg-slate-800 rounded-full;
}
::-webkit-scrollbar-thumb:hover {
  @apply bg-slate-300 dark:bg-slate-700;
}
</style>
