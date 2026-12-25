import { createRouter, createWebHistory } from 'vue-router'
import MainLayout from '@/layouts/MainLayout.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: MainLayout,
      children: [
        {
          path: '',
          name: 'dashboard',
          component: () => import('@/views/DashboardView.vue')
        },
        {
          path: 'stats',
          name: 'stats',
          component: () => import('@/views/StatsView.vue')
        },
        {
          path: 'budget',
          name: 'budget',
          component: () => import('@/views/BudgetView.vue')
        },
        {
          path: 'settings',
          name: 'settings',
          component: () => import('@/views/SettingsView.vue')
        },
        {
          path: 'recent',
          name: 'recent',
          component: () => import('@/views/RecentView.vue')
        },
        {
          path: 'log-day',
          name: 'log-day',
          component: () => import('@/views/LogDayView.vue')
        }
      ]
    }
  ]
})

export default router
