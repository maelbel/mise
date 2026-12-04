import { describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import type { VueWrapper } from '@vue/test-utils'
import PasswordRules from '~/components/common/PasswordRules.vue'
import ProfileAccount from '~/components/profile/ProfileAccount.vue'

registerEndpoint('/api/_auth/session', () => ({
  user: { id: 1, email: 'member@example.test', name: 'Member', isAdmin: false, mustChangePassword: false },
}))

/** Each rule's text and whether it is met, as a screen reader would hear it. */
const read = (wrapper: VueWrapper) => wrapper.findAll('[aria-label="Règles du mot de passe"] li').map((li) => li.text().replace(/\s+/g, ' '))

describe('PasswordRules', () => {
  it('starts with no rule met', async () => {
    const wrapper = await mountSuspended(PasswordRules, { props: { password: '', confirm: '' } })
    expect(read(wrapper)).toEqual([
      'Au moins 12 caractères : pas encore respectée',
      'Les deux mots de passe correspondent : pas encore respectée',
    ])
  })

  it('ticks the length once long enough, and the match once both are the same', async () => {
    const wrapper = await mountSuspended(PasswordRules, { props: { password: 'correct-horse', confirm: 'correct' } })
    expect(read(wrapper)).toEqual([
      'Au moins 12 caractères : respectée',
      'Les deux mots de passe correspondent : pas encore respectée',
    ])
    await wrapper.setProps({ confirm: 'correct-horse' })
    expect(read(wrapper)[1]).toBe('Les deux mots de passe correspondent : respectée')
  })

  it('hides the icons from screen readers', async () => {
    const wrapper = await mountSuspended(PasswordRules, { props: { password: '', confirm: '' } })
    expect(wrapper.findAll('svg').every((svg) => svg.attributes('aria-hidden') === 'true')).toBe(true)
  })
})

describe('ProfileAccount password change', () => {
  it('shows the rules and updates them while typing', async () => {
    const wrapper = await mountSuspended(ProfileAccount)
    expect(wrapper.find('[aria-label="Règles du mot de passe"]').exists()).toBe(false)

    await wrapper.findAll('button').find((b) => b.text() === 'Changer le mot de passe')!.trigger('click')
    const [, next, again] = wrapper.findAll('input')
    await next!.setValue('correct-horse')
    await again!.setValue('correct-horse')
    expect(read(wrapper)).toEqual([
      'Au moins 12 caractères : respectée',
      'Les deux mots de passe correspondent : respectée',
    ])
    expect(wrapper.text()).not.toContain('caractères ou plus')
  })
})
