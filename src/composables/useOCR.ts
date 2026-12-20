import { createWorker } from 'tesseract.js'
import type { Worker } from 'tesseract.js'
import { ref, onUnmounted } from 'vue'
import type { OCRResult } from '@/schemas/receipt.schema'
import { parseOCRText } from '@/utils/ocrHeuristics'

// Minimal WebAssembly SIMD feature probe (same bytes used by wasm-feature-detect).
const SIMD_PROBE = new Uint8Array([
  0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15,
  253, 98, 11
])

function supportsWasmSimd(): boolean {
  try {
    return typeof WebAssembly !== 'undefined' && WebAssembly.validate(SIMD_PROBE)
  } catch {
    return false
  }
}

function tesseractAssetPath(file: string): string {
  return `${import.meta.env.BASE_URL}tesseract/${file}`
}

export function useOCR() {
  const isScanning = ref(false)
  const progress = ref(0)
  const status = ref<string>('idle')
  const error = ref<string | null>(null)

  // Keep track of worker to terminate on unmount
  let worker: Worker | null = null

  const initializeWorker = async () => {
    try {
      const coreFile = supportsWasmSimd()
        ? 'tesseract-core-simd-lstm.wasm.js'
        : 'tesseract-core-lstm.wasm.js'

      // Assets are loaded on demand from /tesseract (not PWA-precached).
      worker = await createWorker('eng', undefined, {
        workerPath: tesseractAssetPath('worker.min.js'),
        corePath: tesseractAssetPath(coreFile),
        langPath: `${import.meta.env.BASE_URL}tesseract`,
        gzip: true
      })

      // That's it! worker is now ready to use.
      status.value = 'ready'
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to initialize OCR'
      error.value = message
      console.error(err)
    }
  }

  const scanImage = async (image: Blob | string): Promise<OCRResult | null> => {
    if (!worker) await initializeWorker()
    if (!worker) return null

    isScanning.value = true
    error.value = null
    progress.value = 0

    try {
      const { data } = await worker.recognize(image)
      const parsed = parseOCRText(data.text)
      parsed.confidence = data.confidence
      status.value = 'ready'
      return parsed
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'OCR failed'
      error.value = message
      status.value = 'error'
      return null
    } finally {
      isScanning.value = false
    }
  }

  onUnmounted(async () => {
    if (worker) {
      await worker.terminate()
      worker = null
    }
  })

  return {
    scanImage,
    isScanning,
    progress,
    status,
    error
  }
}
