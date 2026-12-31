import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import { nextTick } from 'vue'
import LocationPickerModal from '@/components/map/LocationPickerModal.vue'

const mocks = vi.hoisted(() => ({
  getInitialCenter: vi.fn(),
  coords: null as ReturnType<typeof ref> | null,
  suggestions: null as ReturnType<typeof ref> | null,
  setupMessage: null as ReturnType<typeof ref> | null,
  search: vi.fn(),
  reverseGeocode: vi.fn()
}))

vi.mock('@headlessui/vue', async () => {
  const { defineComponent, h } = await import('vue')
  const slotDiv = (name: string) =>
    defineComponent({
      name,
      setup(_, { slots }) {
        return () => h('div', slots.default?.())
      }
    })
  return {
    TransitionRoot: defineComponent({
      name: 'TransitionRoot',
      props: { show: { type: Boolean, default: true } },
      setup(props, { slots }) {
        return () => (props.show ? h('div', slots.default?.()) : null)
      }
    }),
    TransitionChild: slotDiv('TransitionChild'),
    Dialog: slotDiv('Dialog'),
    DialogPanel: slotDiv('DialogPanel'),
    DialogTitle: slotDiv('DialogTitle')
  }
})

vi.mock('@vueuse/core', async () => {
  const { ref } = await import('vue')
  mocks.coords = ref({ latitude: Infinity, longitude: Infinity })
  return {
    useGeolocation: () => ({ coords: mocks.coords }),
    useDebounceFn: (fn: (...args: unknown[]) => unknown) => fn
  }
})

vi.mock('@/composables/map/useLeafletMap', async () => {
  const { ref } = await import('vue')
  return {
    useLeafletMap: () => ({
      zoom: ref(13),
      getInitialCenter: mocks.getInitialCenter,
      getLastUsedLocation: vi.fn().mockResolvedValue(null)
    })
  }
})

vi.mock('@/composables/map/useGeocoding', async () => {
  const { ref } = await import('vue')
  mocks.suggestions = ref([])
  mocks.setupMessage = ref(null)
  return {
    useGeocoding: () => ({
      search: mocks.search,
      suggestions: mocks.suggestions,
      setupMessage: mocks.setupMessage,
      isLoading: ref(false),
      reverseGeocode: mocks.reverseGeocode
    })
  }
})

vi.mock('leaflet', () => ({
  default: {
    Icon: {
      Default: {
        prototype: {},
        mergeOptions: vi.fn()
      }
    }
  }
}))

vi.mock('@vue-leaflet/vue-leaflet', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    LMap: defineComponent({
      name: 'LMap',
      props: { center: { type: Array, default: null }, zoom: { type: Number, default: 13 } },
      setup(_, { slots }) {
        return () => h('div', { class: 'l-map-stub' }, slots.default?.())
      }
    }),
    LTileLayer: defineComponent({
      name: 'LTileLayer',
      setup() {
        return () => h('div', { class: 'l-tile-stub' })
      }
    }),
    LMarker: defineComponent({
      name: 'LMarker',
      props: { latLng: { type: Array, default: null } },
      setup() {
        return () => h('div', { class: 'l-marker-stub' })
      }
    })
  }
})

const { LMap, LMarker } = await import('@vue-leaflet/vue-leaflet')

function mountModal(props: Record<string, unknown> = {}) {
  return mount(LocationPickerModal, {
    props: { isOpen: false, ...props },
    global: {
      stubs: {
        Input: {
          template:
            '<input :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
          props: ['modelValue']
        }
      }
    }
  })
}

describe('LocationPickerModal', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getInitialCenter.mockResolvedValue([6.13, 1.22])
    mocks.reverseGeocode.mockResolvedValue('Somewhere')
    if (mocks.coords) mocks.coords.value = { latitude: Infinity, longitude: Infinity }
  })

  it('opens as a full-screen map and centers on the user location when geolocation arrives', async () => {
    const wrapper = mountModal()
    await wrapper.setProps({ isOpen: true })
    await flushPromises()
    await nextTick()

    expect(wrapper.html()).toContain('h-[100dvh]')
    expect(wrapper.html()).toContain('w-screen')
    expect(wrapper.find('.l-map-stub').exists()).toBe(true)
    expect(mocks.getInitialCenter).toHaveBeenCalled()
    expect(wrapper.findComponent(LMap).props('center')).toEqual([6.13, 1.22])

    mocks.coords!.value = { latitude: 6.1378, longitude: 1.2123 }
    await nextTick()

    expect(wrapper.findComponent(LMap).props('center')).toEqual([6.1378, 1.2123])
    expect(wrapper.findComponent(LMarker).props('latLng')).toEqual([6.1378, 1.2123])
  })

  it('keeps an explicit initial location instead of overriding it with geolocation', async () => {
    mocks.coords!.value = { latitude: 6.1378, longitude: 1.2123 }
    const wrapper = mountModal({
      initialLocation: { latitude: 48.8566, longitude: 2.3522, label: 'Paris' }
    })
    await wrapper.setProps({ isOpen: true })
    await flushPromises()
    await nextTick()

    expect(wrapper.findComponent(LMap).props('center')).toEqual([48.8566, 2.3522])

    mocks.coords!.value = { latitude: 6.1378, longitude: 1.2123 }
    await nextTick()
    expect(wrapper.findComponent(LMap).props('center')).toEqual([48.8566, 2.3522])
  })

  it('confirms the current marker and closes', async () => {
    mocks.coords!.value = { latitude: 6.1378, longitude: 1.2123 }
    const wrapper = mountModal()
    await wrapper.setProps({ isOpen: true })
    await flushPromises()
    await nextTick()

    const confirmButton = wrapper
      .findAll('button')
      .find((button) => button.text().includes('Confirm Location'))
    expect(confirmButton).toBeTruthy()
    await confirmButton!.trigger('click')

    expect(wrapper.emitted('confirm')?.[0]?.[0]).toMatchObject({
      latitude: 6.1378,
      longitude: 1.2123
    })
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('cancels without confirming or capturing GPS', async () => {
    const wrapper = mountModal()
    await wrapper.setProps({ isOpen: true })
    await flushPromises()
    const closeButton = wrapper.find('button[aria-label="Close map"]')
    await closeButton.trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
    expect(wrapper.emitted('confirm')).toBeUndefined()
  })

  it('shows geocoding not set up message from useGeocoding', async () => {
    mocks.setupMessage!.value = 'Geocoding not set up'
    const wrapper = mountModal()
    await wrapper.setProps({ isOpen: true })
    await flushPromises()
    expect(wrapper.text()).toContain('Geocoding not set up')
    mocks.setupMessage!.value = null
  })
})
