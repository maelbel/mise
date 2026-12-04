import { describe, expect, it } from 'vitest'
import type { Profile } from '#shared/types/domain'
import { emptyProfile } from '#shared/utils/targets'
import { hasUnsavedProfileChanges, profileFromForm, profileToForm } from '../../app/utils/profileForm'

const saved: Profile = {
  ...emptyProfile(),
  sex: 'male', birthDate: '1992-03-14', heightCm: 178, weightKg: 74, activity: 1,
  diet: ['vegetarian', 'gluten_free'], avoid: ['Arachides', 'Céleri'], weeklyBudgetCents: 8550,
}

describe('profile form', () => {
  it('gives back the profile it was filled from', () => {
    expect(profileFromForm(profileToForm(saved))).toEqual(saved)
  })

  it('has no unsaved changes right after filling', () => {
    expect(hasUnsavedProfileChanges(profileToForm(saved), saved)).toBe(false)
  })

  it('sees a changed value', () => {
    const form = profileToForm(saved)
    form.weightKg = '75'
    expect(hasUnsavedProfileChanges(form, saved)).toBe(true)
  })

  it('treats a value typed another way as the same', () => {
    const form = profileToForm(saved)
    form.weightKg = '74,'
    form.weeklyBudget = '85,50'
    expect(hasUnsavedProfileChanges(form, saved)).toBe(false)
  })

  it('ignores the order of diets and foods to avoid', () => {
    const form = profileToForm(saved)
    form.diet = ['gluten_free', 'vegetarian']
    form.avoid = ['Céleri', 'Arachides']
    expect(hasUnsavedProfileChanges(form, saved)).toBe(false)
  })

  it('ignores a food typed but not added yet', () => {
    const form = profileToForm(saved)
    form.avoidDraft = 'Moutarde'
    expect(hasUnsavedProfileChanges(form, saved)).toBe(false)
  })

  it('ignores turning on own targets while they are all empty', () => {
    const form = profileToForm(saved)
    form.manual = true
    expect(hasUnsavedProfileChanges(form, saved)).toBe(false)
    form.targetKcal = '2200'
    expect(hasUnsavedProfileChanges(form, saved)).toBe(true)
  })

  it('ignores the pace while the goal is to maintain', () => {
    const form = profileToForm(saved)
    form.pace = 'fast'
    expect(hasUnsavedProfileChanges(form, saved)).toBe(false)
    form.goal = 'lose'
    expect(hasUnsavedProfileChanges(form, saved)).toBe(true)
  })
})
