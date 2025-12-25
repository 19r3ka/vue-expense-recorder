<script setup lang="ts">
import { ref } from 'vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import BottomNav from '@/components/layout/BottomNav.vue'
import NewExpenseForm from '@/components/ExpenseFormNew.vue'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { createFormattingProvider } from '@/composables/formatting/useFormattingProvider'

// Initialize the formatting provider for all children
createFormattingProvider()

const isAddingExpense = ref(false)
</script>

<template>
  <div
    class="min-h-screen bg-background font-display text-foreground antialiased overflow-x-hidden relative selection:bg-primary/30"
  >
    <!-- 3.1 Header: Sticky, backdrop-blurred -->
    <AppHeader />

    <!-- 3.1 The Canvas: constrained to max-w-lg mx-auto -->
    <main class="w-full max-w-lg mx-auto pb-32">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" @add-expense="isAddingExpense = true" />
        </transition>
      </router-view>
    </main>

    <!-- 3.1 The Action Zone: Fixed footer with centered FAB -->
    <BottomNav @add-expense="isAddingExpense = true" />

    <!-- Add Expense Modal (Action Zone / FAB target) -->
    <div
      v-if="isAddingExpense"
      class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-md transition-all"
    >
      <Card class="w-full max-w-lg shadow-2xl border border-border bg-card">
        <CardHeader class="pb-2">
          <CardTitle class="text-2xl font-bold">New Expense</CardTitle>
          <CardDescription>Keep track of your spending habits.</CardDescription>
        </CardHeader>
        <CardContent class="pt-4">
          <NewExpenseForm @expense-saved="isAddingExpense = false" />
          <Button
            variant="ghost"
            class="w-full mt-2 text-muted-foreground"
            @click="isAddingExpense = false"
          >
            Cancel
          </Button>
        </CardContent>
      </Card>
    </div>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
