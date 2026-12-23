import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { createI18n } from 'vue-i18n'
import ExpenseFormNew from '@/components/ExpenseFormNew.vue'
import LedgerEntry from '@/components/ledger/LedgerEntry.vue'
import CameraCapture from '@/components/ui/CameraCapture.vue'
import { Select } from '@/components/ui/select'
import en from '@/locales/en.json'
import type { ExpenseItem } from '@/schemas/expense.schema'

const mocks = vi.hoisted(() => ({
  compressImage: vi.fn(),
  scanImage: vi.fn(),
  createExpense: vi.fn(),
  uploadReceipt: vi.fn(),
  fetchDrafts: vi.fn(),
  deriveMainCategory: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
  dbReceiptsGet: vi.fn(),
  dbDraftsDelete: vi.fn()
}))

vi.mock('vue-sonner', () => ({ toast: mocks.toast }))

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

vi.mock('@/composables/useOCR', async () => {
  const { ref } = await import('vue')
  return {
    useOCR: () => ({
      scanImage: mocks.scanImage,
      isScanning: ref(false),
      progress: ref(0),
      status: ref('idle')
    })
  }
})

vi.mock('@/stores/expenses', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/stores/expenses')>()
  return {
    ...actual,
    useExpensesStore: () => ({
      isLoading: false,
      createExpense: mocks.createExpense,
      uploadReceipt: mocks.uploadReceipt
    })
  }
})

vi.mock('@/stores/drafts', () => ({
  useDraftsStore: () => ({
    fetchDrafts: mocks.fetchDrafts
  })
}))

vi.mock('@/composables/useAutoCategorization', () => ({
  useAutoCategorization: () => ({
    deriveMainCategory: mocks.deriveMainCategory,
    predictCategory: vi.fn()
  })
}))

vi.mock('@/db/dexie', () => ({
  db: {
    receipts: { get: mocks.dbReceiptsGet },
    drafts: { delete: mocks.dbDraftsDelete }
  }
}))

const i18n = createI18n({
  legacy: false,
  locale: 'en',
  messages: { en }
})

const receiptBlob = new Blob(['compressed'], { type: 'image/webp' })
const receiptMetadata = {
  id: 'img-new',
  mimeType: 'image/webp',
  size: 10,
  createdAt: '2026-12-23T14:00:00.000Z'
}

function mountForm(props: Record<string, unknown> = {}) {
  return mount(ExpenseFormNew, {
    props,
    global: {
      plugins: [i18n],
      stubs: {
        LocationPickerModal: true,
        OCRStatusIndicator: true
      }
    }
  })
}

async function selectReceipt(wrapper: ReturnType<typeof mountForm>) {
  const input = wrapper.find('input[type="file"]')
  const file = new File(['receipt'], 'receipt.png', { type: 'image/png' })
  Object.defineProperty(input.element, 'files', { configurable: true, value: [file] })
  await input.trigger('change')
  await flushPromises()
  await flushPromises()
  await nextTick()
}

function selects(wrapper: ReturnType<typeof mountForm>) {
  return wrapper.findAllComponents(Select)
}

function ledgerItems(wrapper: ReturnType<typeof mountForm>): ExpenseItem[] {
  return wrapper.findComponent(LedgerEntry).props('modelValue') as ExpenseItem[]
}

describe('ExpenseFormNew behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.compressImage.mockResolvedValue({ blob: receiptBlob, metadata: receiptMetadata })
    mocks.scanImage.mockResolvedValue(null)
    mocks.deriveMainCategory.mockReturnValue('Food')
    mocks.createExpense.mockResolvedValue({ success: true, data: { id: 'exp-1' } })
    mocks.uploadReceipt.mockResolvedValue({ success: true })
    mocks.dbReceiptsGet.mockResolvedValue(undefined)
    mocks.dbDraftsDelete.mockResolvedValue(undefined)
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(() => 'blob:mock-preview')
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn()
    })
  })

  it('renders defaults: XOF currency, zero amount, category placeholder, required fields', () => {
    const wrapper = mountForm()
    const selectsList = selects(wrapper)

    expect(selectsList).toHaveLength(2)
    expect(selectsList[0].props('modelValue')).toBe('XOF')
    expect(selectsList[1].props('modelValue')).toBe('')
    expect((wrapper.find('#amount').element as HTMLInputElement).value).toBe('0')
    expect(wrapper.text()).toContain('XOF')
    expect(wrapper.text()).toContain('Select category')
    expect(wrapper.find('#description').attributes('required')).toBeDefined()
    expect(wrapper.find('#amount').attributes('required')).toBeDefined()
    expect(wrapper.find('#date').attributes('type')).toBe('datetime-local')
  })

  it('manual mode: items update amount and auto-category, lock amount, preserve manual category', async () => {
    const wrapper = mountForm()
    const item = {
      id: 'i1',
      description: 'Lunch',
      category: 'Other',
      quantity: 1,
      unitPrice: 25,
      total: 25
    } as ExpenseItem

    await wrapper.findComponent(LedgerEntry).vm.$emit('update:modelValue', [item])
    await nextTick()

    expect((wrapper.find('#amount').element as HTMLInputElement).value).toBe('25')
    expect(wrapper.find('#amount').attributes('readonly')).toBeDefined()
    expect(selects(wrapper)[1].props('modelValue')).toBe('Other')

    // User-selected category must not be overwritten by later item changes.
    selects(wrapper)[1].vm.$emit('update:modelValue', 'Housing')
    await nextTick()
    await wrapper
      .findComponent(LedgerEntry)
      .vm.$emit('update:modelValue', [{ ...item, total: 30, unitPrice: 30 }])
    await nextTick()

    expect(selects(wrapper)[1].props('modelValue')).toBe('Housing')
    expect((wrapper.find('#amount').element as HTMLInputElement).value).toBe('30')
  })

  it('manual mode: deleting all items keeps last amount and makes amount editable', async () => {
    const wrapper = mountForm()
    const item = {
      id: 'i1',
      description: 'Lunch',
      category: 'Food',
      quantity: 1,
      unitPrice: 25,
      total: 25
    } as ExpenseItem

    await wrapper.findComponent(LedgerEntry).vm.$emit('update:modelValue', [item])
    await nextTick()
    await wrapper.findComponent(LedgerEntry).vm.$emit('update:modelValue', [])
    await nextTick()

    expect((wrapper.find('#amount').element as HTMLInputElement).value).toBe('25')
    expect(wrapper.find('#amount').attributes('readonly')).toBeUndefined()
  })

  it('auto-generates and refreshes the description for multiple items', async () => {
    const wrapper = mountForm()
    const ledger = wrapper.findComponent(LedgerEntry)
    const items = [
      {
        id: 'i1',
        description: 'Bonbon',
        category: 'GiftDonation',
        quantity: 1,
        unitPrice: 2000,
        total: 2000
      },
      {
        id: 'i2',
        description: 'Condoms',
        category: 'HealthPersonalCare',
        quantity: 1,
        unitPrice: 500,
        total: 500
      }
    ] as ExpenseItem[]

    await ledger.vm.$emit('update:modelValue', items)
    await nextTick()

    const generateButton = wrapper.findAll('button').find((b) => b.text().includes('Auto-generate'))
    expect(generateButton).toBeTruthy()
    await generateButton!.trigger('click')
    expect((wrapper.find('#description').element as HTMLInputElement).value).toBe(
      'Bonbon & Condoms'
    )

    // An auto-generated description refreshes when the item list changes.
    await ledger.vm.$emit('update:modelValue', [
      items[0],
      { ...items[1], description: 'Condoms Plus' }
    ])
    await nextTick()
    await generateButton!.trigger('click')
    expect((wrapper.find('#description').element as HTMLInputElement).value).toBe(
      'Bonbon & Condoms Plus'
    )
  })

  it('reflects a shared item category in the expense category field', async () => {
    const wrapper = mountForm()
    const ledger = wrapper.findComponent(LedgerEntry)
    const item = {
      id: 'i1',
      description: 'Gift',
      category: 'GiftDonation',
      quantity: 1,
      unitPrice: 10,
      total: 10
    } as ExpenseItem

    await ledger.vm.$emit('update:modelValue', [item, { ...item, id: 'i2' }])
    await nextTick()
    expect(selects(wrapper)[1].props('modelValue')).toBe('GiftDonation')

    await ledger.vm.$emit('update:modelValue', [
      { ...item, category: 'HealthPersonalCare' },
      { ...item, id: 'i2', category: 'HealthPersonalCare' }
    ])
    await nextTick()
    expect(selects(wrapper)[1].props('modelValue')).toBe('HealthPersonalCare')
  })

  it('updates the form total from itemized totals including cleared input', async () => {
    const wrapper = mountForm()
    const addItemButton = wrapper.findAll('button').find((b) => b.text().includes('Add Item'))
    expect(addItemButton).toBeTruthy()
    await addItemButton!.trigger('click')
    await addItemButton!.trigger('click')
    await nextTick()

    const ledger = wrapper.findComponent(LedgerEntry)
    const totals = ledger.findAll('input[type="number"]')
    expect(totals).toHaveLength(2)

    await totals[0].setValue(2000)
    await totals[0].trigger('input')
    await nextTick()
    expect((wrapper.find('#amount').element as HTMLInputElement).value).toBe('2000')

    await totals[1].setValue(500)
    await totals[1].trigger('input')
    await nextTick()
    expect((wrapper.find('#amount').element as HTMLInputElement).value).toBe('2500')

    await totals[1].setValue('')
    await totals[1].trigger('input')
    await nextTick()
    expect((wrapper.find('#amount').element as HTMLInputElement).value).toBe('2000')
  })

  it('OCR capture fills amount, currency, merchant and adds an adjustment item for positive delta', async () => {
    mocks.scanImage.mockResolvedValue({
      amount: 100,
      currency: 'USD',
      merchant: 'Market',
      date: '2026-12-23T10:00:00.000Z',
      lineItems: [{ description: 'Milk', quantity: 2, unitPrice: 15, totalPrice: 30 }],
      confidence: 90
    })
    const wrapper = mountForm()

    await selectReceipt(wrapper)

    expect(mocks.compressImage).toHaveBeenCalledTimes(1)
    expect(mocks.scanImage).toHaveBeenCalledWith(receiptBlob)
    expect((wrapper.find('#amount').element as HTMLInputElement).value).toBe('100')
    expect(wrapper.find('#amount').attributes('readonly')).toBeUndefined()
    expect(selects(wrapper)[0].props('modelValue')).toBe('USD')
    expect((wrapper.find('#description').element as HTMLInputElement).value).toBe('Market')
    const items = ledgerItems(wrapper)
    expect(items).toHaveLength(2)
    expect(items[0]).toMatchObject({
      description: 'Milk',
      quantity: 2,
      unitPrice: 15,
      total: 30,
      category: 'Other'
    })
    expect(items[1]).toMatchObject({
      description: 'Adjustment / Other',
      quantity: 1,
      unitPrice: 70,
      total: 70,
      category: 'Other',
      isAutoGenerated: true
    })
    expect(wrapper.find('img[alt="Receipt Preview"]').exists()).toBe(true)
    expect(mocks.toast.success).toHaveBeenCalledWith(
      'OCR updated: Amount, Currency, Date/Time, Merchant, Line Items'
    )
  })

  it('OCR conflicts keep existing manual values and warn', async () => {
    mocks.scanImage.mockResolvedValue({
      amount: 100,
      currency: 'USD',
      merchant: 'OCR Merchant',
      confidence: 80
    })
    const wrapper = mountForm()

    await wrapper.find('#description').setValue('Manual desc')
    await wrapper.find('#amount').setValue(50)
    selects(wrapper)[0].vm.$emit('update:modelValue', 'EUR')
    await nextTick()

    await selectReceipt(wrapper)

    expect((wrapper.find('#description').element as HTMLInputElement).value).toBe('Manual desc')
    expect((wrapper.find('#amount').element as HTMLInputElement).value).toBe('50')
    expect(selects(wrapper)[0].props('modelValue')).toBe('EUR')
    expect(mocks.toast.warning).toHaveBeenCalledWith(
      'OCR detected different values for: Amount, Currency, Merchant',
      expect.objectContaining({ description: 'The manual values were kept.' })
    )
  })

  it('OCR with no usable data leaves the form unchanged and shows info', async () => {
    mocks.scanImage.mockResolvedValue({ confidence: 10 })
    const wrapper = mountForm()

    await selectReceipt(wrapper)

    expect((wrapper.find('#description').element as HTMLInputElement).value).toBe('')
    expect((wrapper.find('#amount').element as HTMLInputElement).value).toBe('0')
    expect(ledgerItems(wrapper)).toHaveLength(0)
    expect(mocks.toast.info).toHaveBeenCalledWith('OCR finished but no usable data was found.')
  })

  it('hydrates from a draft, loads receipt preview, and rebalances positive delta', async () => {
    const draft = {
      id: 'draft-1',
      receiptImageId: 'img-1',
      status: 'ready',
      createdAt: '2026-12-23T09:00:00.000Z',
      ocrData: {
        amount: 100,
        currency: 'USD',
        merchant: 'Draft Shop',
        date: '2026-12-23T09:00:00.000Z',
        lineItems: [{ description: 'Bread', quantity: 1, totalPrice: 40 }],
        confidence: 85
      }
    }
    mocks.dbReceiptsGet.mockResolvedValue({
      id: 'img-1',
      mimeType: 'image/webp',
      size: 12,
      createdAt: '2026-12-23T09:00:00.000Z',
      blob: new Blob(['receipt'], { type: 'image/webp' })
    })
    const wrapper = mountForm({ initialDraft: draft })
    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve, 20))
    await nextTick()

    expect((wrapper.find('#amount').element as HTMLInputElement).value).toBe('100')
    expect(selects(wrapper)[0].props('modelValue')).toBe('USD')
    expect((wrapper.find('#description').element as HTMLInputElement).value).toBe('Draft Shop')
    const items = ledgerItems(wrapper)
    expect(items).toHaveLength(2)
    expect(items[0].description).toBe('Bread')
    expect(items[1]).toMatchObject({
      description: 'Adjustment / Other',
      total: 60,
      unitPrice: 60,
      category: 'Other',
      isAutoGenerated: true
    })
    expect(wrapper.find('img[alt="Receipt Preview"]').exists()).toBe(true)
  })

  it('submits the expense payload and emits saved', async () => {
    const wrapper = mountForm()
    await wrapper.find('#description').setValue('Form test')
    await wrapper.find('#amount').setValue(12.5)
    selects(wrapper)[1].vm.$emit('update:modelValue', 'Food')
    await nextTick()

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mocks.createExpense).toHaveBeenCalledWith(
      expect.objectContaining({
        description: 'Form test',
        amount: 12.5,
        currency: 'XOF',
        category: 'Food',
        userId: 'user-1',
        items: undefined
      })
    )
    expect(mocks.uploadReceipt).not.toHaveBeenCalled()
    expect(mocks.toast.success).toHaveBeenCalledWith('Expense saved successfully')
    expect(wrapper.emitted('expense-saved')).toHaveLength(1)
  })

  it('aborts submit when receipt upload fails', async () => {
    mocks.scanImage.mockResolvedValue(null)
    mocks.uploadReceipt.mockResolvedValue({
      success: false,
      error: { message: 'Storage full' }
    })
    const wrapper = mountForm()
    await selectReceipt(wrapper)
    await wrapper.find('#description').setValue('With receipt')
    await wrapper.find('#amount').setValue(20)
    selects(wrapper)[1].vm.$emit('update:modelValue', 'Food')
    await nextTick()

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mocks.uploadReceipt).toHaveBeenCalledTimes(1)
    expect(mocks.createExpense).not.toHaveBeenCalled()
    expect(mocks.toast.error).toHaveBeenCalledWith('Failed to upload receipt: Storage full')
  })

  it('removes an attached receipt preview', async () => {
    mocks.scanImage.mockResolvedValue(null)
    const wrapper = mountForm()
    await selectReceipt(wrapper)
    expect(wrapper.find('img[alt="Receipt Preview"]').exists()).toBe(true)

    const removeButtons = wrapper.findAll('button').filter((b) => b.text().includes('Remove'))
    expect(removeButtons.length).toBeGreaterThan(0)
    await removeButtons[0].trigger('click')
    await nextTick()

    expect(wrapper.find('img[alt="Receipt Preview"]').exists()).toBe(false)
    expect(wrapper.findComponent(CameraCapture).exists()).toBe(true)
  })
})
