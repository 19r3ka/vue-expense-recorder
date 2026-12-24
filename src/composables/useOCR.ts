import { createWorker } from 'tesseract.js'
import type { Worker } from 'tesseract.js'
import { ref, onUnmounted } from 'vue'
import type { OCRResult } from '@/schemas/receipt.schema'
import { parseOCRText } from '@/utils/ocrHeuristics'

export function useOCR() {
  const isScanning = ref(false)
  const progress = ref(0)
  const status = ref<string>('idle')
  const error = ref<string | null>(null)

  // Keep track of worker to terminate on unmount
  let worker: Worker | null = null

  const initializeWorker = async () => {
    try {
      const tessBasePath = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/tesseract/`
      const tessBaseUrl = new URL(tessBasePath, window.location.origin).href

      worker = await createWorker('eng', undefined, {
        workerPath: `${tessBaseUrl}worker.min.js`,
        corePath: tessBaseUrl,
        langPath: tessBaseUrl
      })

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
