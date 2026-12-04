import { describe, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { getQuery } from 'h3'
import type { Suggestion } from '#shared/types/domain'
import ChefStatus from '~/components/week/ChefStatus.vue'
import ChefTip from '~/components/week/ChefTip.vue'

const suggestion = (summary: string): Suggestion => ({
  id: 'protein', label: 'Plus de protéines', question: 'Augmenter mes protéines cette semaine',
  summary, text: summary, changes: [{ day: 0, slot: 'dinner', fromRecipeId: 1, toRecipeId: 2 }], deltaProtein: 20, deltaKcal: 300,
})

/** Answers per week, released by hand so a test controls the order. */
const releases = new Map<string, () => void>()
registerEndpoint('/api/chef/suggestions', {
  method: 'GET',
  handler: async (event) => {
    const week = String(getQuery(event).week)
    if (week === 'broken') throw new Error('down')
    await new Promise<void>((resolve) => releases.set(week, resolve))
    return [suggestion(`Pour ${week}`)]
  },
})

describe('loading Chef’s suggestions', () => {
  it('drops the old suggestions at once, and keeps only the latest answer', async () => {
    const chef = useChefStore()
    chef.suggestions = [suggestion('Ancienne')]

    const first = chef.load('2026-11-30')
    expect(chef.suggestions).toEqual([])
    expect(chef.loading).toBe(true)
    const second = chef.load('2026-12-07')
    await vi.waitFor(() => expect(releases.has('2026-12-07')).toBe(true))
    releases.get('2026-12-07')!()
    await second
    await vi.waitFor(() => expect(releases.has('2026-11-30')).toBe(true))
    releases.get('2026-11-30')!()
    await first

    expect(chef.suggestions.map((s) => s.summary)).toEqual(['Pour 2026-12-07'])
    expect(chef.loading).toBe(false)
  })

  it('says so when Chef could not answer', async () => {
    const chef = useChefStore()
    chef.refresh('broken')
    const wrapper = await mountSuspended(ChefStatus)
    await vi.waitFor(() => expect(chef.failed).toBe(true))
    expect(wrapper.text()).toContain('Chef n’a pas pu répondre')
  })

  it('shows that Chef is thinking, on the page and in the phone tip', async () => {
    const chef = useChefStore()
    chef.suggestions = []
    chef.loading = true
    expect((await mountSuspended(ChefStatus)).text()).toContain('Chef réfléchit…')
    expect((await mountSuspended(ChefTip)).text()).toContain('Chef réfléchit…')
    chef.loading = false
  })
})
