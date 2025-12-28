// Tesseract.js type definitions
declare module 'tesseract.js' {
  export interface WorkerOptions {
    corePath?: string
    langPath?: string
    workerPath?: string
    cachePath?: string
    cacheMethod?: string
    workerBlobURL?: boolean
    gzip?: boolean
    logger?: (arg: { status: string; progress: number }) => void
    errorHandler?: (arg: unknown) => void
  }

  export interface ImageLike {
    // Basic image types supported by Tesseract
    width?: number
    height?: number
  }

  export interface RecognizeResult {
    data: {
      text: string
      confidence: number
      lines: {
        text: string
        confidence: number
        bbox: { x0: number; y0: number; x1: number; y1: number }
      }[]
    }
  }

  export interface Worker {
    load(): Promise<void>
    loadLanguage(lang: string): Promise<void>
    initialize(lang: string): Promise<void>
    recognize(
      image: ImageLike | string | Blob | File,
      options?: Record<string, unknown>
    ): Promise<RecognizeResult>
    terminate(): Promise<void>
  }

  export function createWorker(
    lang?: string,
    oem?: number,
    options?: WorkerOptions
  ): Promise<Worker>

  export function createWorker(options?: WorkerOptions): Promise<Worker>

  const Tesseract: {
    createWorker: typeof createWorker
  }

  export default Tesseract
}

// Browser Image Compression type definitions
declare module 'browser-image-compression' {
  export interface Options {
    maxSizeMB?: number
    maxWidthOrHeight?: number
    useWebWorker?: boolean
    maxIteration?: number
    exifOrientation?: number
    fileType?: string
    initialQuality?: number
    alwaysKeepResolution?: boolean
  }

  function imageCompression(file: File, options: Options): Promise<File>

  export default imageCompression
}
