import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import ExpenseFormNew from '@/components/ExpenseFormNew.vue'
import ExpensesList from '@/components/ExpensesList.vue'
import ExpenseEditDrawer from '@/components/ledger/ExpenseEditDrawer.vue'
import LedgerEntry from '@/components/ledger/LedgerEntry.vue'
import { useExpensesStore } from '@/stores/expenses'
import en from '@/locales/en.json'
import type { Expense } from '@/schemas/expense.schema'

const mocks = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
  state: {
    expenses: [] as Expense[],
    receipts: [] as Array<{ id: string; blob: Blob; mimeType: string; size: number }>,
    drafts: [] as unknown[]
  }
}))

vi.mock('vue-sonner', () => ({ toast: mocks.toast }))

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
    DialogTitle: defineComponent({
      name: 'DialogTitle',
      setup(_, { slots }) {
        return () => h('h3', slots.default?.())
      }
    }),
    Combobox: slotDiv('Combobox'),
    ComboboxInput: defineComponent({
      name: 'ComboboxInput',
      setup() {
        return () => h('input')
      }
    }),
    ComboboxButton: defineComponent({
      name: 'ComboboxButton',
      setup(_, { slots }) {
        return () => h('button', { type: 'button' }, slots.default?.())
      }
    }),
    ComboboxOptions: slotDiv('ComboboxOptions'),
    ComboboxOption: defineComponent({
      name: 'ComboboxOption',
      props: { value: { type: null, default: undefined } },
      setup(_, { slots }) {
        return () => h('div', slots.default?.({ selected: false, active: false }))
      }
    })
  }
})

vi.mock('@/db/dexie', () => {
  const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T
  return {
    db: {
      expenses: {
        add: vi.fn(async (expense: Expense) => {
          mocks.state.expenses.push(clone(expense))
          return expense.id
        }),
        put: vi.fn(async (expense: Expense) => {
          const index = mocks.state.expenses.findIndex((e) => e.id === expense.id)
          if (index >= 0) mocks.state.expenses[index] = clone(expense)
          else mocks.state.expenses.push(clone(expense))
          return expense.id
        }),
        delete: vi.fn(async (id: string) => {
          const index = mocks.state.expenses.findIndex((e) => e.id === id)
          if (index >= 0) mocks.state.expenses.splice(index, 1)
        }),
        orderBy: vi.fn((field: keyof Expense) => ({
          reverse: () => ({
            toArray: async () =>
              [...mocks.state.expenses].sort((a, b) =>
                String(b[field]).localeCompare(String(a[field]))
              )
          })
        }))
      },
      receipts: {
        add: vi.fn(async (receipt: { id: string; blob: Blob; mimeType: string; size: number }) => {
          mocks.state.receipts.push(receipt)
        }),
        get: vi.fn(async (id: string) => mocks.state.receipts.find((r) => r.id === id)),
        delete: vi.fn(async (id: string) => {
          const index = mocks.state.receipts.findIndex((r) => r.id === id)
          if (index >= 0) mocks.state.receipts.splice(index, 1)
        })
      },
      drafts: {
        orderBy: vi.fn(() => ({
          reverse: () => ({ toArray: async () => [...mocks.state.drafts] })
        })),
        add: vi.fn(async (draft: unknown) => {
          mocks.state.drafts.push(draft)
        }),
        update: vi.fn(async () => 1),
        delete: vi.fn(async () => {})
      }
    }
  }
})

const i18n = createI18n({
  legacy: false,
  locale: 'en',
  messages: { en }
})

function mountForm(pinia: ReturnType<typeof createPinia>) {
  return mount(ExpenseFormNew, {
    global: {
      plugins: [i18n, pinia],
      stubs: { LocationPickerModal: true, OCRStatusIndicator: true }
    }
  })
}

async function addExpenseThroughForm(pinia: ReturnType<typeof createPinia>) {
  const wrapper = mountForm(pinia)
  const addItemButton = wrapper.findAll('button').find((b) => b.text().includes('Add Item'))
  await addItemButton!.trigger('click')
  await nextTick()

  const ledger = wrapper.findComponent(LedgerEntry)
  await wrapper.find('input[placeholder="Item name"]').setValue('Lunch')
  const itemTotal = ledger.find('input[type="number"]')
  await itemTotal.setValue(25)
  await itemTotal.trigger('input')
  await nextTick()

  await wrapper.find('#description').setValue('Lunch with team')
  await nextTick()
  await wrapper.find('form').trigger('submit')
  await flushPromises()
  return wrapper
}

function mountEditDrawer(pinia: ReturnType<typeof createPinia>, expense: Expense) {
  return mount(ExpenseEditDrawer, {
    props: { expense, open: true },
    global: {
      plugins: [i18n, pinia],
      stubs: {
        LocationPickerModal: true,
        OCRStatusIndicator: true,
        CameraCapture: true
      }
    }
  })
}

describe('Expense CRUD integration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.state.expenses.splice(0, mocks.state.expenses.length)
    mocks.state.receipts.splice(0, mocks.state.receipts.length)
    mocks.state.drafts.splice(0, mocks.state.drafts.length)
    setActivePinia(createPinia())
  })

  it('rejects an expense with no line items', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useExpensesStore()
    const wrapper = mountForm(pinia)

    await wrapper.find('#description').setValue('No items')
    await wrapper.find('#amount').setValue(12)
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mocks.state.expenses).toHaveLength(0)
    expect(store.expenses).toHaveLength(0)
    expect(mocks.toast.error).toHaveBeenCalledWith(expect.stringContaining('Validation failed'))
    expect(mocks.toast.success).not.toHaveBeenCalled()
  })

  it('adds, reads, edits and removes an expense through the UI and store', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useExpensesStore()

    // ADD
    const formWrapper = await addExpenseThroughForm(pinia)
    expect(formWrapper.emitted('expense-saved')).toHaveLength(1)
    expect(mocks.state.expenses).toHaveLength(1)
    expect(store.expenses).toHaveLength(1)
    const createdId = store.expenses[0].id
    expect(store.expenses[0]).toMatchObject({
      description: 'Lunch with team',
      amount: 25,
      currency: 'XOF',
      category: 'Other'
    })
    expect(store.expenses[0].items).toHaveLength(1)

    // READ (fresh Pinia/store from DB)
    const readPinia = createPinia()
    setActivePinia(readPinia)
    const readStore = useExpensesStore()
    const readResult = await readStore.fetchExpenses()
    expect(readResult.success).toBe(true)
    expect(readStore.expenses).toHaveLength(1)
    expect(readStore.expenses[0].id).toBe(createdId)

    const listWrapper = mount(ExpensesList, {
      global: { plugins: [i18n, readPinia] }
    })
    expect(listWrapper.text()).toContain('Lunch with team')
    expect(listWrapper.text()).toContain('25')
    expect(listWrapper.text()).toContain('Other')

    // EDIT via edit drawer (description + item total)
    const editWrapper = mountEditDrawer(readPinia, readStore.expenses[0])
    const descriptionInput = editWrapper
      .findAll('input')
      .find((input) => (input.element as HTMLInputElement).value === 'Lunch with team')
    expect(descriptionInput).toBeTruthy()
    await descriptionInput!.setValue('Team dinner')

    const editLedger = editWrapper.findComponent(LedgerEntry)
    const itemTotal = editLedger.find('input[type="number"]')
    await itemTotal.setValue(30)
    await itemTotal.trigger('input')
    await nextTick()

    const saveButton = editWrapper
      .findAll('button')
      .find((button) => button.text().includes('Save Changes'))
    expect(saveButton).toBeTruthy()
    await saveButton!.trigger('click')
    await flushPromises()

    expect(mocks.state.expenses).toHaveLength(1)
    expect(mocks.state.expenses[0]).toMatchObject({
      id: createdId,
      description: 'Team dinner',
      amount: 30
    })
    expect(mocks.state.expenses[0].items[0].total).toBe(30)
    expect(readStore.expenses.find((e) => e.id === createdId)).toMatchObject({
      description: 'Team dinner',
      amount: 30
    })
    expect(mocks.toast.success).toHaveBeenCalledWith('Expense updated successfully')
    expect(editWrapper.emitted('close')).toHaveLength(1)

    // REMOVE via edit drawer confirmation
    const deleteWrapper = mountEditDrawer(
      readPinia,
      readStore.expenses.find((e) => e.id === createdId)!
    )
    const deleteButton = deleteWrapper
      .findAll('button')
      .find((button) => button.text().trim() === 'Delete')
    expect(deleteButton).toBeTruthy()
    await deleteButton!.trigger('click')
    await nextTick()

    const confirmDelete = deleteWrapper
      .findAll('button')
      .filter((button) => button.text().trim() === 'Delete')
      .at(-1)
    expect(confirmDelete).toBeTruthy()
    await confirmDelete!.trigger('click')
    await flushPromises()

    expect(mocks.state.expenses).toHaveLength(0)
    expect(readStore.expenses).toHaveLength(0)
    expect(mocks.toast.success).toHaveBeenCalledWith('Expense deleted successfully')
    expect(deleteWrapper.emitted('close')).toHaveLength(1)
  }, 20000)
})
