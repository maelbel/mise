import { describe, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { readBody } from 'h3'
import type { Suggestion, WeekPlan } from '#shared/types/domain'
import ChefTip from '~/components/week/ChefTip.vue'
import { starterData } from '../fixtures'

function setUp(): { suggestion: Suggestion, plan: WeekPlan } {
  const { recipes, recipeId, plan } = starterData()
  useRecipesStore().recipes = recipes
  usePlanStore().plan = plan
  const suggestion: Suggestion = {
    id: 'protein', label: 'Plus de protéines', question: 'Augmenter mes protéines cette semaine',
    summary: 'Vos dîners de semaine sont vos repas les moins riches en protéines.',
    text: 'Vos dîners de semaine sont vos repas les moins riches en protéines. Remplacer la soupe par les pâtes.',
    changes: [{ day: 0, slot: 'dinner', fromRecipeId: recipeId('lentil'), toRecipeId: recipeId('salmon') }],
    deltaProtein: 20, deltaKcal: 370,
  }
  useChefStore().suggestions = [suggestion]
  return { suggestion, plan }
}

describe('ChefTip', () => {
  it('is hidden when Chef has nothing to change', async () => {
    setUp()
    useChefStore().suggestions = []
    const wrapper = await mountSuspended(ChefTip)
    expect(wrapper.find('section').exists()).toBe(false)
  })

  it('shows the finding folded, and the swaps once unfolded', async () => {
    setUp()
    const wrapper = await mountSuspended(ChefTip)
    const toggle = wrapper.find('button[aria-expanded]')
    expect(toggle.text()).toContain('Vos dîners de semaine sont vos repas les moins riches en protéines.')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.text()).not.toContain('Appliquer')

    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(wrapper.text()).toContain('Lundi · Dîner')
    expect(wrapper.text()).toContain('Pâtes crémeuses au saumon')
    expect(wrapper.text()).toContain('Appliquer 1 changement')
    // The summary isn't repeated in the unfolded text.
    expect(wrapper.text().split('moins riches en protéines').length - 1).toBe(1)
    expect(wrapper.text()).toContain('Remplacer la soupe par les pâtes.')
  })

  it('applies the swaps to the week and folds back', async () => {
    const { suggestion, plan } = setUp()
    let sent: unknown
    registerEndpoint('/api/plan/slots', {
      method: 'PATCH',
      handler: async (event) => {
        sent = await readBody(event)
        return plan
      },
    })
    const wrapper = await mountSuspended(ChefTip)
    await wrapper.find('button[aria-expanded]').trigger('click')
    await wrapper.findAll('button').find((b) => b.text() === 'Appliquer 1 changement')!.trigger('click')

    await vi.waitFor(() => expect(wrapper.find('button[aria-expanded]').attributes('aria-expanded')).toBe('false'))
    const change = suggestion.changes[0]!
    expect(sent).toEqual({ week: plan.weekStart, updates: [{ day: change.day, slot: change.slot, recipeId: change.toRecipeId }] })
    expect(usePlanStore().lastChange?.note).toBe('Chef a appliqué 1 changement')
  })
})
