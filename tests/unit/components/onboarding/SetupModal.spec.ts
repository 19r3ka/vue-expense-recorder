import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import SetupModal from '@/components/onboarding/SetupModal.vue'
import { createPinia, setActivePinia } from 'pinia'

// Polyfill ResizeObserver
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// Mock dependencies
const mockSettingsStore = {
  defaultCurrency: 'USD',
  isFirstRun: true,
  completeOnboarding: vi.fn(),
  setDefaultCurrency: vi.fn(),
  setLastKnownLocation: vi.fn()
}

vi.mock('@/stores/settings', () => ({
  useSettingsStore: () => mockSettingsStore
}))

describe('SetupModal.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders step 1 initially', () => {
    const wrapper = mount(SetupModal, {
      props: { open: true },
      global: {
        stubs: {
          TransitionRoot: { template: '<div><slot /></div>' },
          TransitionChild: { template: '<div><slot /></div>' },
          Dialog: { template: '<div><slot /></div>' },
          DialogPanel: { template: '<div><slot /></div>' },
          DialogTitle: { template: '<div><slot /></div>' }
        }
      }
    })
    expect(wrapper.text()).toContain('Primary Currency')
    expect(wrapper.text()).not.toContain('Enable Location Services')
  })

  it('advances to step 2 on clicking next', async () => {
    const wrapper = mount(SetupModal, {
      props: { open: true },
      global: {
        stubs: {
          TransitionRoot: { template: '<div><slot /></div>' },
          TransitionChild: { template: '<div><slot /></div>' },
          Dialog: { template: '<div><slot /></div>' },
          DialogPanel: { template: '<div><slot /></div>' },
          DialogTitle: { template: '<div><slot /></div>' }
        }
      }
    })

    // Find Next button
    const buttons = wrapper.findAll('button')
    const nextBtn = buttons.find((b) => b.text().includes('Next'))
    await nextBtn?.trigger('click')

    expect(wrapper.text()).toContain('Enable Location Services')
  })

  it('calls store methods on finish', async () => {
    const wrapper = mount(SetupModal, {
      props: { open: true },
      global: {
        stubs: {
          TransitionRoot: { template: '<div><slot /></div>' },
          TransitionChild: { template: '<div><slot /></div>' },
          Dialog: { template: '<div><slot /></div>' },
          DialogPanel: { template: '<div><slot /></div>' },
          DialogTitle: { template: '<div><slot /></div>' }
        }
      }
    })

    // Advance to step 2
    const buttons1 = wrapper.findAll('button')
    const nextBtn = buttons1.find((b) => b.text().includes('Next'))
    await nextBtn?.trigger('click')

    // Finish
    const buttons2 = wrapper.findAll('button')
    const finishBtn = buttons2.find((b) => b.text().includes('Get Started'))
    await finishBtn?.trigger('click')

    expect(mockSettingsStore.setDefaultCurrency).toHaveBeenCalledWith('USD')
    expect(mockSettingsStore.completeOnboarding).toHaveBeenCalled()
    expect(wrapper.emitted('close')).toBeTruthy()
  })
})
