import { mkdir, appendFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath, URL } from 'node:url'

import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import VueDevTools from 'vite-plugin-vue-devtools'
import { VitePWA } from 'vite-plugin-pwa'

const rawBase = process.env.VITE_BASE || '/'
const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`

const LOG_DIR = fileURLToPath(new URL('./logs', import.meta.url))
const CLIENT_LOG = resolve(LOG_DIR, 'client.log')
const MAX_BODY_BYTES = 16 * 1024
const MAX_LINE_CHARS = 1000

function clientLogPlugin(): Plugin {
  let writeQueue = Promise.resolve()

  return {
    name: 'client-log',
    apply: 'serve',
    async configureServer(server) {
      await mkdir(LOG_DIR, { recursive: true })

      // Lightweight request trace so we can tell whether the phone reached the dev server.
      server.middlewares.use((req, _res, next) => {
        const accept = String(req.headers.accept ?? '')
        const ua = String(req.headers['user-agent'] ?? '').slice(0, 120)
        if (req.method === 'GET' && accept.includes('text/html')) {
          console.log(
            `[dev-log] page ${req.url} from ${req.socket.remoteAddress ?? '?'} ua="${ua}"`
          )
        } else if (req.url?.startsWith('/__client-log')) {
          console.log(`[dev-log] client-log ${req.method} from ${req.socket.remoteAddress ?? '?'}`)
        }
        next()
      })

      server.middlewares.use('/__client-log', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end()
          return
        }

        const chunks: Buffer[] = []
        let size = 0
        let rejected = false

        req.on('data', (chunk: Buffer) => {
          if (rejected) return
          size += chunk.length
          if (size > MAX_BODY_BYTES) {
            rejected = true
            res.statusCode = 413
            res.end()
            return
          }
          chunks.push(chunk)
        })

        req.on('end', () => {
          if (rejected) return
          const raw = Buffer.concat(chunks as unknown as readonly Uint8Array[])
            .toString('utf8')
            .trim()
          if (!raw) {
            res.statusCode = 204
            res.end()
            return
          }
          const line = `${raw.slice(0, MAX_LINE_CHARS)}\n`
          writeQueue = writeQueue
            .then(() => appendFile(CLIENT_LOG, line, 'utf8'))
            .catch((err) => console.error('[client-log] write failed', err))
          res.statusCode = 204
          res.end()
        })

        req.on('error', () => {
          if (!res.writableEnded) {
            res.statusCode = 400
            res.end()
          }
        })
      })
    }
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  base,
  server: {
    port: 4173,
    strictPort: true,
    watch: {
      ignored: ['**/logs/**', '**/coverage/**', '**/dist/**']
    }
  },
  plugins: [
    clientLogPlugin(),
    vue(),
    VueDevTools(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,wasm,gz,woff2}'],
        // Increase the maximum file size to cache (default is 2MB)
        maximumFileSizeToCacheInBytes: 5242880, // 5MB
        // Add tesseract assets to precache
        additionalManifestEntries: [
          { url: 'tesseract/eng.traineddata.gz', revision: null },
          { url: 'tesseract/tesseract-core-lstm.js', revision: null },
          { url: 'tesseract/tesseract-core-lstm.wasm', revision: null },
          { url: 'tesseract/tesseract-core-lstm.wasm.js', revision: null },
          { url: 'tesseract/tesseract-core-relaxedsimd-lstm.js', revision: null },
          { url: 'tesseract/tesseract-core-relaxedsimd-lstm.wasm', revision: null },
          { url: 'tesseract/tesseract-core-relaxedsimd-lstm.wasm.js', revision: null },
          { url: 'tesseract/tesseract-core-relaxedsimd.js', revision: null },
          { url: 'tesseract/tesseract-core-relaxedsimd.wasm', revision: null },
          { url: 'tesseract/tesseract-core-relaxedsimd.wasm.js', revision: null },
          { url: 'tesseract/tesseract-core-simd-lstm.js', revision: null },
          { url: 'tesseract/tesseract-core-simd-lstm.wasm', revision: null },
          { url: 'tesseract/tesseract-core-simd-lstm.wasm.js', revision: null },
          { url: 'tesseract/tesseract-core-simd.js', revision: null },
          { url: 'tesseract/tesseract-core-simd.wasm', revision: null },
          { url: 'tesseract/tesseract-core-simd.wasm.js', revision: null },
          { url: 'tesseract/tesseract-core.js', revision: null },
          { url: 'tesseract/tesseract-core.wasm', revision: null },
          { url: 'tesseract/tesseract-core.wasm.js', revision: null },
          { url: 'tesseract/worker.min.js', revision: null }
        ]
      },
      manifest: {
        start_url: base,
        scope: base,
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
