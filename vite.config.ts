import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import VueDevTools from 'vite-plugin-vue-devtools'
import { VitePWA } from 'vite-plugin-pwa'

// https://vitejs.dev/config/
export default defineConfig({
  base: '/vue-expense-recorder/', // Set base path to match repo name
  plugins: [
    vue(),
    VueDevTools(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,wasm,gz,woff2}'],
        // Tesseract assets are loaded on demand when OCR starts, not precached.
        globIgnores: ['tesseract/**'],
        // Increase the maximum file size to cache (default is 2MB)
        maximumFileSizeToCacheInBytes: 5242880 // 5MB
      },
      manifest: {
        name: 'Vue Expense Recorder',
        short_name: 'ExpenseRecorder',
        description: 'A PWA for recording expenses',
        theme_color: '#ffffff',
        icons: [
          {
            src: 'favicon.ico',
            sizes: '192x192',
            type: 'image/png'
          }
        ]
      }
    })
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  build: {
    target: 'esnext',
    outDir: 'dist'
  }
})
