import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import OCRStatusIndicator from '@/components/ui/OCRStatusIndicator.vue'

describe('OCRStatusIndicator', () => {
  it('renders nothing when idle', () => {
    const wrapper = mount(OCRStatusIndicator, {
      props: { status: 'idle', progress: 0, isScanning: false }
    })

    expect(wrapper.text()).toBe('')
    expect(wrapper.find('svg').exists()).toBe(false)
  })

  it('shows scanning label, spinner, and progress bar', () => {
    const wrapper = mount(OCRStatusIndicator, {
      props: { status: 'ready', progress: 0.5, isScanning: true }
    })

    expect(wrapper.text()).toContain('Scanning...')
    expect(wrapper.find('.animate-spin').exists()).toBe(true)
    const bar = wrapper.find('.bg-blue-500.h-full')
    expect(bar.attributes('style')).toContain('width: 50%')
  })

  it('hides progress bar while scanning with zero progress', () => {
    const wrapper = mount(OCRStatusIndicator, {
      props: { status: 'ready', progress: 0, isScanning: true }
    })

    expect(wrapper.text()).toContain('Scanning...')
    expect(wrapper.find('.bg-blue-500.h-full').exists()).toBe(false)
  })

  it('shows Text Ready with green check when ready and not scanning', () => {
    const wrapper = mount(OCRStatusIndicator, {
      props: { status: 'ready', progress: 1, isScanning: false }
    })

    expect(wrapper.text()).toContain('Text Ready')
    expect(wrapper.find('.text-green-500').exists()).toBe(true)
    expect(wrapper.find('.animate-spin').exists()).toBe(false)
  })

  it('shows raw error status text', () => {
    const wrapper = mount(OCRStatusIndicator, {
      props: { status: 'error', progress: 0, isScanning: false }
    })

    expect(wrapper.text()).toContain('error')
  })
})
