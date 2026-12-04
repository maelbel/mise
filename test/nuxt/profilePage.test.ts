import { describe, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import type { VueWrapper } from '@vue/test-utils'
import { readBody } from 'h3'
import type { Profile, ProfileResponse } from '#shared/types/domain'
import { ageOn, emptyProfile, todayIso } from '#shared/utils/targets'
import ProfilePage from '~/pages/profile.vue'
import ProfileHeader from '~/components/profile/ProfileHeader.vue'
import ProfileAppearance from '~/components/profile/ProfileAppearance.vue'

const response: ProfileResponse = {
  profile: { ...emptyProfile(), heightCm: 178, weightKg: 74 },
  targets: null,
  breakdown: null,
  manual: false,
}

registerEndpoint('/api/profile', { method: 'GET', handler: () => response })
registerEndpoint('/api/_auth/session', () => ({
  user: { id: 1, email: 'admin@example.test', name: 'Admin', isAdmin: true, mustChangePassword: false },
}))

const weightInput = (wrapper: VueWrapper) =>
  wrapper.findAll('input').find((i) => (i.element as HTMLInputElement).value === '74')!

describe('profile page', () => {
  it('opens on Nutrition, without a save bar', async () => {
    const wrapper = await mountSuspended(ProfilePage, { route: '/profile' })
    expect(wrapper.text()).toContain('Pour estimer vos besoins')
    expect(wrapper.text()).not.toContain('E-mail de connexion')
    expect(wrapper.find('[aria-label="Enregistrement du profil"]').exists()).toBe(false)
  })

  it('opens the tab named in the URL', async () => {
    const wrapper = await mountSuspended(ProfilePage, { route: '/profile?tab=compte' })
    expect(wrapper.text()).toContain('E-mail de connexion')
    expect(wrapper.text()).toContain('Vous êtes administrateur')
    expect(wrapper.text()).not.toContain('Pour estimer vos besoins')
  })

  it('shows unsaved changes and puts the saved values back on Annuler', async () => {
    const wrapper = await mountSuspended(ProfilePage, { route: '/profile' })
    await weightInput(wrapper).setValue('80')

    const bar = wrapper.find('[aria-label="Enregistrement du profil"]')
    expect(bar.exists()).toBe(true)
    expect(wrapper.find('[role="tab"]').text()).toContain('non enregistré')

    await bar.findAll('button').find((b) => b.text() === 'Annuler')!.trigger('click')
    expect(wrapper.find('[aria-label="Enregistrement du profil"]').exists()).toBe(false)
    expect(wrapper.findAll('input').some((i) => (i.element as HTMLInputElement).value === '74')).toBe(true)
  })

  it('hides the save bar once the changes are saved', async () => {
    let saved: Profile | undefined
    registerEndpoint('/api/profile', {
      method: 'PUT',
      handler: async (event) => {
        saved = await readBody<Profile>(event)
        return { ...response, profile: saved }
      },
    })
    const wrapper = await mountSuspended(ProfilePage, { route: '/profile' })
    await weightInput(wrapper).setValue('80')

    await wrapper.find('[aria-label="Enregistrement du profil"]').findAll('button').find((b) => b.text() === 'Enregistrer')!.trigger('click')
    await vi.waitFor(() => expect(wrapper.find('[aria-label="Enregistrement du profil"]').exists()).toBe(false))
    expect(saved?.weightKg).toBe(80)
    expect(wrapper.text()).toContain('Profil enregistré')
  })
})

describe('profile header', () => {
  it('shows the first name, then age, e-mail and role', async () => {
    const wrapper = await mountSuspended(ProfileHeader, { props: { birthDate: '1992-03-14' } })
    expect(wrapper.find('h1').text()).toBe('Admin')
    expect(wrapper.text()).toContain(`${ageOn('1992-03-14', todayIso())} ans · admin@example.test · administrateur de la famille`)
  })

  it('leaves the age out without a birth date', async () => {
    const wrapper = await mountSuspended(ProfileHeader, { props: { birthDate: null } })
    expect(wrapper.findAll('p').at(-1)!.text()).toBe('admin@example.test · administrateur de la famille')
  })
})

describe('appearance', () => {
  it('shows the current choice and switches when another is picked', async () => {
    const colorMode = useColorMode()
    colorMode.preference = 'system'
    const wrapper = await mountSuspended(ProfileAppearance)
    const choice = (label: string) => wrapper.findAll('[role="radio"]').find((b) => b.text() === label)!
    expect(choice('Système').attributes('aria-checked')).toBe('true')

    await choice('Sombre').trigger('click')
    expect(colorMode.preference).toBe('dark')
    expect(choice('Sombre').attributes('aria-checked')).toBe('true')

    await choice('Système').trigger('click')
    expect(colorMode.preference).toBe('system')
  })
})
