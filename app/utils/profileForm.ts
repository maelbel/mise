import type { Goal, Pace, Profile, Sex } from '#shared/types/domain'

/** What the profile inputs hold: text for numbers, so a half-typed value stays as typed. */
export interface ProfileForm {
  sex: Sex | null
  birthDate: string
  heightCm: string
  weightKg: string
  activity: number | null
  goal: Goal
  pace: Pace
  diet: string[]
  avoid: string[]
  avoidDraft: string
  weekdayMaxMinutes: string
  weeklyBudget: string
  manual: boolean
  targetKcal: string
  targetProtein: string
  targetCarbs: string
  targetFat: string
}

const text = (n: number | null): string => (n == null ? '' : String(n))

/** A number typed with a comma or a dot; null when empty or not a number. */
export function parseDecimal(v: string): number | null {
  const n = Number(v.trim().replace(',', '.'))
  return v.trim() === '' || Number.isNaN(n) ? null : n
}

function parseWhole(v: string): number | null {
  const n = parseDecimal(v)
  return n == null ? null : Math.round(n)
}

export function profileToForm(p: Profile): ProfileForm {
  return {
    sex: p.sex, birthDate: p.birthDate ?? '', heightCm: text(p.heightCm), weightKg: text(p.weightKg),
    activity: p.activity, goal: p.goal, pace: p.pace, diet: [...p.diet], avoid: [...p.avoid], avoidDraft: '',
    weekdayMaxMinutes: text(p.weekdayMaxMinutes),
    weeklyBudget: p.weeklyBudgetCents == null ? '' : String(p.weeklyBudgetCents / 100),
    manual: [p.targetKcal, p.targetProtein, p.targetCarbs, p.targetFat].some((v) => v != null),
    targetKcal: text(p.targetKcal), targetProtein: text(p.targetProtein), targetCarbs: text(p.targetCarbs), targetFat: text(p.targetFat),
  }
}

/** The profile the form would save. */
export function profileFromForm(form: ProfileForm): Profile {
  const budget = parseDecimal(form.weeklyBudget)
  return {
    sex: form.sex, birthDate: form.birthDate || null, heightCm: parseDecimal(form.heightCm), weightKg: parseDecimal(form.weightKg),
    activity: form.activity, goal: form.goal, pace: form.goal === 'maintain' ? 'normal' : form.pace,
    diet: form.diet, avoid: form.avoid,
    weekdayMaxMinutes: parseWhole(form.weekdayMaxMinutes),
    weeklyBudgetCents: budget == null ? null : Math.round(budget * 100),
    targetKcal: form.manual ? parseWhole(form.targetKcal) : null,
    targetProtein: form.manual ? parseWhole(form.targetProtein) : null,
    targetCarbs: form.manual ? parseWhole(form.targetCarbs) : null,
    targetFat: form.manual ? parseWhole(form.targetFat) : null,
  }
}

/** A profile in a form that compares equal however it was typed or ordered. */
function comparable(p: Profile): string {
  return JSON.stringify({ ...p, diet: [...p.diet].sort(), avoid: [...p.avoid].sort() })
}

/**
 * Whether saving the form would change the saved profile. Both go through the
 * same conversion, so "74," and 74, or diets picked in another order, are the same.
 */
export function hasUnsavedProfileChanges(form: ProfileForm, saved: Profile): boolean {
  return comparable(profileFromForm(form)) !== comparable(profileFromForm(profileToForm(saved)))
}
