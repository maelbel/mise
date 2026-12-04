import { describe, expect, it, vi } from 'vitest'
import type { ChefContext } from '../../server/services/chef/advisor'
import { buildChefRequest, createClaudeAdvisor, mergeAnswer, type ChefAnswer } from '../../server/services/chef/claudeAdvisor'
import { ruleAdvisor } from '../../server/services/chef/ruleAdvisor'
import { loadChefConfig } from '../../server/utils/config'
import { starterData, withSlot } from '../fixtures'

function context(): ChefContext & ReturnType<typeof starterData> {
  const data = starterData()
  return { ...data, recipes: data.recipesById, ingredients: data.ingredientsById }
}

/** Claude's answer for the starter week: lentil soup → salmon pasta on weekday dinners. */
function proteinAnswer(ctx: ReturnType<typeof context>): ChefAnswer {
  return {
    suggestions: [{
      id: 'protein',
      summary: 'Vos dîners de semaine manquent de protéines.',
      explanation: 'Les pâtes au saumon remplacent la soupe de lentilles du lundi au vendredi.',
      swaps: [0, 1, 2, 3, 4].map((day) => ({ day, slot: 'dinner' as const, recipe_id: ctx.recipeId('salmon') })),
    }],
  }
}

describe('what Chef sends to Claude', () => {
  it('leaves out recipes with foods to avoid, and the preferences themselves', () => {
    const ctx = context()
    let plan = ctx.plan
    for (const day of [5, 6]) plan = withSlot(plan, day, 'dinner', { recipeId: ctx.recipeId('chicken') })
    const request = buildChefRequest({ ...ctx, plan, preferences: { diet: [], avoid: ['Saumon'], weekdayMaxMinutes: null } })

    expect(request.recipes.map((r) => r.id)).not.toContain(ctx.recipeId('salmon'))
    const sent = JSON.stringify(request).toLowerCase()
    expect(sent).not.toContain('saumon')
    expect(sent).not.toContain('avoid')
    expect(sent).not.toContain('diet')
  })

  it('keeps a planned recipe it may not propose, marked as such', () => {
    const ctx = context()
    const request = buildChefRequest({ ...ctx, preferences: { diet: [], avoid: ['Saumon'], weekdayMaxMinutes: null } })
    expect(request.recipes.find((r) => r.id === ctx.recipeId('salmon'))).toMatchObject({ can_propose: false, weekday_ok: false })
  })

  it('marks the recipes too long for a weekday', () => {
    const ctx = context()
    const request = buildChefRequest({ ...ctx, preferences: { diet: [], avoid: [], weekdayMaxMinutes: 20 } })
    expect(request.recipes.find((r) => r.id === ctx.recipeId('lentil'))).toMatchObject({ can_propose: true, weekday_ok: false })
    expect(request.recipes.find((r) => r.id === ctx.recipeId('salmon'))).toMatchObject({ can_propose: true, weekday_ok: true })
  })
})

describe('Claude’s answer', () => {
  it('becomes a suggestion with Mise’s own totals', async () => {
    const ctx = context()
    const merged = mergeAnswer(proteinAnswer(ctx), ctx, buildChefRequest(ctx), await ruleAdvisor.suggestions(ctx))
    const protein = merged.find((s) => s.id === 'protein')!
    expect(protein.summary).toBe('Vos dîners de semaine manquent de protéines.')
    expect(protein.text).toBe('Vos dîners de semaine manquent de protéines. Les pâtes au saumon remplacent la soupe de lentilles du lundi au vendredi.')
    expect(protein.changes).toHaveLength(5)
    expect(protein.changes[0]).toEqual({ day: 0, slot: 'dinner', fromRecipeId: ctx.recipeId('lentil'), toRecipeId: ctx.recipeId('salmon') })
    expect(protein.deltaProtein).toBe(5 * (38 - 18))
    expect(merged.map((s) => s.id)).toEqual(['protein', 'lighter', 'variety', 'stock'])
  })

  it.each([
    ['an unknown recipe', { day: 0, slot: 'dinner', recipe_id: 999 }],
    ['a meal that isn’t planned', { day: 7, slot: 'dinner', recipe_id: 2 }],
    ['the recipe already there', { day: 0, slot: 'breakfast', recipe_id: 1 }],
  ] as const)('falls back to the rules when a swap names %s', async (_, swap) => {
    const ctx = context()
    const rules = await ruleAdvisor.suggestions(ctx)
    const answer = proteinAnswer(ctx)
    answer.suggestions[0]!.swaps.push({ ...swap })
    expect(mergeAnswer(answer, ctx, buildChefRequest(ctx), rules)[0]).toEqual(rules[0])
  })

  it('falls back to the rules for a weekday recipe over the time limit, or a meal swapped twice', async () => {
    const ctx = { ...context(), preferences: { diet: [], avoid: [], weekdayMaxMinutes: 15 } }
    const rules = await ruleAdvisor.suggestions(ctx)
    expect(mergeAnswer(proteinAnswer(ctx), ctx, buildChefRequest(ctx), rules)[0]).toEqual(rules[0])

    const plain = context()
    const twice = proteinAnswer(plain)
    twice.suggestions[0]!.swaps.push({ day: 0, slot: 'dinner', recipe_id: plain.recipeId('chicken') })
    const plainRules = await ruleAdvisor.suggestions(plain)
    expect(mergeAnswer(twice, plain, buildChefRequest(plain), plainRules)[0]).toEqual(plainRules[0])
  })

  it('keeps the rules for suggestions Claude left out, and always for the storage one', async () => {
    const ctx = context()
    const rules = await ruleAdvisor.suggestions(ctx)
    const merged = mergeAnswer(proteinAnswer(ctx), ctx, buildChefRequest(ctx), rules)
    expect(merged.slice(1)).toEqual(rules.slice(1))
  })
})

describe('Chef on Claude', () => {
  it('asks Claude once for the same week, and again when the week changes', async () => {
    const ctx = context()
    const ask = vi.fn(async () => proteinAnswer(ctx))
    const advisor = createClaudeAdvisor({ ask })
    await Promise.all([advisor.suggestions(ctx), advisor.suggestions(ctx)])
    await advisor.suggestions(ctx)
    expect(ask).toHaveBeenCalledTimes(1)

    await advisor.suggestions({ ...ctx, plan: withSlot(ctx.plan, 6, 'lunch', { portions: 2 }) })
    expect(ask).toHaveBeenCalledTimes(2)
  })

  it.each([
    ['fails', () => Promise.reject(new Error('529 overloaded'))],
    ['declines', () => Promise.resolve(null)],
    ['takes too long', () => new Promise<null>(() => {})],
  ])('answers with the rules when Claude %s', async (_, ask) => {
    const ctx = context()
    const onError = vi.fn()
    const advisor = createClaudeAdvisor({ ask, timeoutMs: 20, onError })
    expect(await advisor.suggestions(ctx)).toEqual(await ruleAdvisor.suggestions(ctx))
  })

  it('asks again after a failure instead of remembering it', async () => {
    const ctx = context()
    const ask = vi.fn().mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce(proteinAnswer(ctx))
    const advisor = createClaudeAdvisor({ ask })
    await advisor.suggestions(ctx)
    const second = await advisor.suggestions(ctx)
    expect(ask).toHaveBeenCalledTimes(2)
    expect(second[0]!.summary).toBe('Vos dîners de semaine manquent de protéines.')
  })
})

describe('Chef settings', () => {
  it('runs on the rules without a key, and defaults to Claude Opus 5.5', () => {
    expect(loadChefConfig({ ANTHROPIC_API_KEY: '' })).toEqual({ apiKey: undefined, model: 'claude-opus-5-5' })
    expect(loadChefConfig({})).toEqual({ apiKey: undefined, model: 'claude-opus-5-5' })
    expect(loadChefConfig({ ANTHROPIC_API_KEY: 'sk-test', CHEF_MODEL: 'claude-sonnet-5-5' })).toEqual({ apiKey: 'sk-test', model: 'claude-sonnet-5-5' })
  })
})
