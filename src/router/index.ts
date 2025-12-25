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
          component: () => import('@/views/DashboardView.vue') // Placeholder to same for now or empty view
        },
        {
          path: 'settings',
          name: 'settings',
          component: () => import('@/views/DashboardView.vue') // Placeholder
        }
      ]
    }
  ]
})

export default router
