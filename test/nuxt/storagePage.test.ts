import { describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { weekNeeds } from '#shared/utils/shopping'
import StoragePage from '~/pages/storage.vue'
import { starterData } from '../fixtures'

const { ingredients, recipes, recipesById, plan } = starterData()
registerEndpoint('/api/ingredients', { method: 'GET', handler: () => ingredients })
registerEndpoint('/api/recipes', { method: 'GET', handler: () => recipes })
registerEndpoint('/api/plan', { method: 'GET', handler: () => plan })

describe('storage page', () => {
  it('sums up on phones how many of the week’s needs storage covers', async () => {
    const needs = weekNeeds(plan, recipesById)
    const needed = ingredients.filter((i) => needs.get(i.id))
    const covered = needed.filter((i) => i.stock >= needs.get(i.id)!).length

    const wrapper = await mountSuspended(StoragePage, { route: '/storage' })
    expect(wrapper.text()).toContain(`${covered}/${needed.length} besoins couverts`)
    // The desktop figures are still there, hidden on phones by CSS.
    expect(wrapper.text()).toContain('Besoins de la semaine couverts')
  })
})
