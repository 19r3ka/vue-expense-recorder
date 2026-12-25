import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PlacePicker from '@/components/map/PlacePicker.vue'

describe('PlacePicker', () => {
  it('emits chip selection and free text only as resolved results', async () => {
    const w = mount(PlacePicker, { props: { places: [{ id: 'p1', name: 'Home' }] } })
    await w.find('button').trigger('click')
    expect(w.emitted('update:modelValue')![0][0]).toEqual({ place_id: 'p1' })
    await w.find('input').setValue('Market')
    await w.findAll('button')[1].trigger('click')
    expect(w.emitted('update:modelValue')![1][0]).toEqual({ place_label_override: 'Market' })
  })
  it('does not emit on empty input', async () => {
    const w = mount(PlacePicker)
    await w.findAll('button')[0].trigger('click')
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })
})
