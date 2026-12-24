import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import TransactionList from '@/components/dashboard/TransactionList.vue'
import type { Expense } from '@/schemas/expense.schema'

function expense(id: string, date: string, description: string): Expense {
  return {
    id,
    userId: 'user-1',
    description,
    amount: 10,
    currency: 'XOF',
    category: 'Food',
    date,
    items: [
      {
        id: `${id}-item`,
        description: 'Item',
        category: 'Food',
        quantity: 1,
        unitPrice: 10,
        total: 10
      }
    ],
    createdAt: date,
    updatedAt: date
  }
}

function mountList(expenses: Expense[], viewAll = false) {
  return mount(TransactionList, {
    props: { expenses, viewAll },
    global: {
      stubs: {
        TransactionItem: {
          props: ['expense'],
          template: '<div class="tx">{{ expense.description }}</div>'
        },
        EmptyState: true
      }
    }
  })
}

describe('TransactionList', () => {
  it('sorts transactions newest first', () => {
    const wrapper = mountList([
      expense('old', '2026-12-01T10:00:00.000Z', 'Oldest'),
      expense('new', '2026-12-23T10:00:00.000Z', 'Newest'),
      expense('mid', '2026-12-10T10:00:00.000Z', 'Middle')
    ])

    expect(wrapper.findAll('.tx').map((node) => node.text())).toEqual([
      'Newest',
      'Middle',
      'Oldest'
    ])
  })

  it('emits toggle-view-all and switches label when active', async () => {
    const wrapper = mountList([expense('a', '2026-12-23T10:00:00.000Z', 'Lunch')])
    const viewAllButton = wrapper
      .findAll('button')
      .find((button) => button.text().includes('View All'))
    expect(viewAllButton).toBeTruthy()

    await viewAllButton!.trigger('click')
    expect(wrapper.emitted('toggle-view-all')).toHaveLength(1)

    await wrapper.setProps({ viewAll: true })
    expect(wrapper.text()).toContain('View Month')
    expect(wrapper.text()).not.toContain('View All')
  })
})
