import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import type { ShoppingList } from '#shared/types/domain'
import ShoppingExport from '~/components/shopping/ShoppingExport.vue'

const list: ShoppingList = {
  weekStart: '2026-11-30',
  totalCents: 0,
  groups: [{
    shelf: 'Fruits & Vegetables',
    items: [{ ingredientId: 1, name: 'Banane', shelf: 'Fruits & Vegetables', unit: 'pcs', quantity: 7, costCents: 210, checked: false }],
  }],
}

/** Opens the menu and gives back its items' labels; the menu renders outside the component. */
async function openMenu(wrapper: VueWrapper): Promise<HTMLElement[]> {
  await wrapper.find('button').trigger('keydown', { key: 'Enter' })
  await flushPromises()
  await vi.waitFor(() => expect(document.body.querySelector('[role="menu"]')).not.toBeNull())
  return [...document.body.querySelectorAll<HTMLElement>('[role="menuitem"]')]
}

describe('ShoppingExport', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  it('copies the list as text and says so', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
    const wrapper = await mountSuspended(ShoppingExport, { props: { list }, attachTo: document.body })

    const copy = (await openMenu(wrapper)).find((e) => e.textContent?.trim() === 'Copier la liste')!
    copy.click()
    await vi.waitFor(() => expect(wrapper.find('button').text()).toBe('Liste copiée'))
    expect(writeText).toHaveBeenCalledWith('Courses · Semaine du 30 novembre au 6 décembre\n\nFruits et légumes\n- Banane — 7 pièces')
    expect(wrapper.find('[role="status"]').text()).toBe('Liste copiée')
  })

  it('offers to share only where the browser can', async () => {
    vi.stubGlobal('navigator', { ...navigator, share: undefined })
    const wrapper = await mountSuspended(ShoppingExport, { props: { list }, attachTo: document.body })
    expect((await openMenu(wrapper)).map((e) => e.textContent?.trim())).toEqual(['Copier la liste', 'Imprimer'])
  })

  it('lists Partager when the browser can share', async () => {
    vi.stubGlobal('navigator', { ...navigator, share: vi.fn().mockResolvedValue(undefined) })
    const wrapper = await mountSuspended(ShoppingExport, { props: { list }, attachTo: document.body })
    expect((await openMenu(wrapper)).map((e) => e.textContent?.trim())).toEqual(['Copier la liste', 'Partager', 'Imprimer'])
  })

  it('is disabled when there is nothing left to buy', async () => {
    const wrapper = await mountSuspended(ShoppingExport, { props: { list, disabled: true } })
    expect(wrapper.find('button').attributes('disabled')).toBeDefined()
  })
})
