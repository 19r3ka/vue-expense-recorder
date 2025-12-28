import imageCompression from 'browser-image-compression'
import { ref } from 'vue'
import { v4 as uuidv4 } from 'uuid'
import type { ReceiptImageMetadata } from '@/schemas/receipt.schema'

export function useImageCompression() {
  const isCompressing = ref(false)
  const error = ref<string | null>(null)

  const compressImage = async (
    file: File
  ): Promise<{ blob: Blob; metadata: ReceiptImageMetadata } | null> => {
    isCompressing.value = true
    error.value = null

    try {
      const options = {
        maxSizeMB: 0.5, // Target < 500KB
        maxWidthOrHeight: 1280, // Max dimension
        useWebWorker: true,
        fileType: 'image/webp',
        initialQuality: 0.7
      }

      const compressedFile = await imageCompression(file, options)

      const metadata: ReceiptImageMetadata = {
        id: uuidv4(),
        mimeType: compressedFile.type,
        size: compressedFile.size,
        createdAt: new Date().toISOString()
      }

      return { blob: compressedFile, metadata }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to compress image'
      error.value = message
      console.error('Compression error:', err)
      return null
    } finally {
      isCompressing.value = false
    }
  }

  return {
    compressImage,
    isCompressing,
    error
  }
}
