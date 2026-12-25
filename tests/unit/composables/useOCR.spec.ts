import { describe, it, expect, vi, beforeEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { useOCR } from '@/composables/useOCR'
import { parseOCRText } from '@/utils/ocrHeuristics'

const mocks = vi.hoisted(() => ({
  createWorker: vi.fn()
}))

vi.mock('tesseract.js', () => ({
  createWorker: mocks.createWorker
}))

type OcrApi = ReturnType<typeof useOCR>

function mountOcr() {
  let ocr!: OcrApi
  const Host = defineComponent({
    setup() {
      ocr = useOCR()
      return () => h('div')
    }
  })
  const wrapper = mount(Host)
  return { wrapper, ocr }
}

describe('useOCR', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('initializes the eng worker and parses recognized text with confidence', async () => {
    const worker = {
      recognize: vi.fn().mockResolvedValue({
        data: { text: 'Lunch 12.50', confidence: 88, lines: [] }
      }),
      terminate: vi.fn().mockResolvedValue(undefined)
    }
    mocks.createWorker.mockResolvedValue(worker)
    const { ocr } = mountOcr()
    const image = new Blob(['img'], { type: 'image/png' })

    const result = await ocr.scanImage(image)

    expect(mocks.createWorker).toHaveBeenCalledWith(
      'eng',
      undefined,
      expect.objectContaining({
        workerPath: expect.stringMatching(/\/tesseract\/worker\.min\.js$/),
        corePath: expect.stringMatching(/\/tesseract\/$/),
        langPath: expect.stringMatching(/\/tesseract\/$/)
      })
    )
    expect(worker.recognize).toHaveBeenCalledWith(image)
    expect(result).toEqual({ ...parseOCRText('Lunch 12.50'), confidence: 88 })
    expect(ocr.status.value).toBe('ready')
    expect(ocr.isScanning.value).toBe(false)
  })

  it('creates the worker lazily with local tesseract asset paths', async () => {
    const worker = {
      recognize: vi.fn().mockResolvedValue({
        data: { text: 'Lunch 12.50', confidence: 88, lines: [] }
      }),
      terminate: vi.fn().mockResolvedValue(undefined)
    }
    mocks.createWorker.mockResolvedValue(worker)
    const { ocr } = mountOcr()

    expect(mocks.createWorker).not.toHaveBeenCalled()

    await ocr.scanImage(new Blob(['img'], { type: 'image/png' }))

    expect(mocks.createWorker).toHaveBeenCalledTimes(1)
    expect(mocks.createWorker).toHaveBeenCalledWith(
      'eng',
      undefined,
      expect.objectContaining({
        workerPath: expect.stringMatching(/\/tesseract\/worker\.min\.js$/),
        corePath: expect.stringMatching(/\/tesseract\/$/),
        langPath: expect.stringMatching(/\/tesseract\/$/)
      })
    )
  })

  it('reuses the existing worker across scans', async () => {
    const recognize = vi
      .fn()
      .mockResolvedValueOnce({ data: { text: 'First 1', confidence: 10, lines: [] } })
      .mockResolvedValueOnce({ data: { text: 'Second 2', confidence: 20, lines: [] } })
    mocks.createWorker.mockResolvedValue({
      recognize,
      terminate: vi.fn().mockResolvedValue(undefined)
    })
    const { ocr } = mountOcr()

    await ocr.scanImage(new Blob(['a'], { type: 'image/png' }))
    await ocr.scanImage(new Blob(['b'], { type: 'image/png' }))

    expect(mocks.createWorker).toHaveBeenCalledTimes(1)
    expect(recognize).toHaveBeenCalledTimes(2)
  })

  it('returns null and records an error when recognition fails', async () => {
    mocks.createWorker.mockResolvedValue({
      recognize: vi.fn().mockRejectedValue(new Error('OCR exploded')),
      terminate: vi.fn().mockResolvedValue(undefined)
    })
    const { ocr } = mountOcr()

    const result = await ocr.scanImage(new Blob(['img'], { type: 'image/png' }))

    expect(result).toBeNull()
    expect(ocr.status.value).toBe('error')
    expect(ocr.error.value).toBe('OCR exploded')
    expect(ocr.isScanning.value).toBe(false)
  })

  it('records worker initialization failure and returns null', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    mocks.createWorker.mockRejectedValue(new Error('init failed'))
    const { ocr } = mountOcr()

    const result = await ocr.scanImage(new Blob(['img'], { type: 'image/png' }))

    expect(result).toBeNull()
    expect(ocr.error.value).toBe('init failed')
    expect(ocr.status.value).toBe('idle')
    consoleError.mockRestore()
  })

  it('terminates the worker on unmount', async () => {
    const terminate = vi.fn().mockResolvedValue(undefined)
    mocks.createWorker.mockResolvedValue({
      recognize: vi.fn().mockResolvedValue({ data: { text: 'x', confidence: 1, lines: [] } }),
      terminate
    })
    const { wrapper, ocr } = mountOcr()
    await ocr.scanImage(new Blob(['img'], { type: 'image/png' }))

    wrapper.unmount()
    await flushPromises()

    expect(terminate).toHaveBeenCalledTimes(1)
  })
  it('uses same-origin local tesseract asset URLs', async () => {
    mocks.createWorker.mockResolvedValue({
      recognize: vi.fn().mockResolvedValue({ data: { text: '', confidence: 0, lines: [] } }),
      terminate: vi.fn().mockResolvedValue(undefined)
    })
    const { ocr } = mountOcr()
    await ocr.scanImage(new Blob(['img'], { type: 'image/png' }))

    const options = mocks.createWorker.mock.calls[0][2] as Record<string, string>
    for (const value of [options.workerPath, options.corePath, options.langPath]) {
      expect(value.startsWith(`${window.location.origin}/`)).toBe(true)
      expect(value).toContain('/tesseract/')
    }
  })
})
