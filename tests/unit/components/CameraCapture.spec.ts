import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import CameraCapture from '@/components/ui/CameraCapture.vue'

const mocks = vi.hoisted(() => ({
  compressImage: vi.fn()
}))

vi.mock('@/composables/useImageCompression', async () => {
  const { ref } = await import('vue')
  return {
    useImageCompression: () => ({
      compressImage: mocks.compressImage,
      isCompressing: ref(false),
      error: ref(null)
    })
  }
})

const metadata = {
  id: 'img-1',
  mimeType: 'image/webp',
  size: 10,
  createdAt: '2026-12-23T14:00:00.000Z'
}

async function chooseFile(wrapper: ReturnType<typeof mount>, file: File) {
  const input = wrapper.find('input[type="file"]')
  Object.defineProperty(input.element, 'files', { configurable: true, value: [file] })
  await input.trigger('change')
  await flushPromises()
}

describe('CameraCapture', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.compressImage.mockResolvedValue({
      blob: new Blob(['img'], { type: 'image/webp' }),
      metadata
    })
  })

  it('renders the default capture trigger and opens the file picker on click', async () => {
    const clickSpy = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {})
    const wrapper = mount(CameraCapture)

    expect(wrapper.text()).toContain('Capture Receipt')
    expect(wrapper.text()).toContain('Camera or Gallery')
    await wrapper.find('button').trigger('click')

    expect(clickSpy).toHaveBeenCalledTimes(1)
    clickSpy.mockRestore()
  })

  it('emits error for non-image files without compressing', async () => {
    const wrapper = mount(CameraCapture)
    const file = new File(['text'], 'note.txt', { type: 'text/plain' })
    await chooseFile(wrapper, file)

    expect(mocks.compressImage).not.toHaveBeenCalled()
    expect(wrapper.emitted('error')).toEqual([['Please select a valid image file']])
  })

  it('compresses an image and emits capture payload', async () => {
    const wrapper = mount(CameraCapture)
    const file = new File(['img'], 'receipt.png', { type: 'image/png' })
    await chooseFile(wrapper, file)

    expect(mocks.compressImage).toHaveBeenCalledWith(file)
    const emitted = wrapper.emitted('capture')
    expect(emitted).toHaveLength(1)
    expect(emitted![0][0]).toMatchObject({ metadata })
  })

  it('emits error when compression returns null and resets the input', async () => {
    mocks.compressImage.mockResolvedValue(null)
    const wrapper = mount(CameraCapture)
    const file = new File(['img'], 'receipt.png', { type: 'image/png' })
    await chooseFile(wrapper, file)

    expect(wrapper.emitted('error')).toEqual([['Failed to process image. Please try again.']])
    expect((wrapper.find('input[type="file"]').element as HTMLInputElement).value).toBe('')
  })

  it('minimal variant renders the slot and triggers the file picker', async () => {
    const clickSpy = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {})
    const wrapper = mount(CameraCapture, {
      props: { minimal: true },
      slots: { default: '<span class="slot-content">Snap</span>' }
    })

    expect(wrapper.find('.slot-content').text()).toBe('Snap')
    await wrapper.find('.camera-capture > div').trigger('click')
    expect(clickSpy).toHaveBeenCalledTimes(1)
    clickSpy.mockRestore()
  })
})
