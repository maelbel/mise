import { createHash } from 'node:crypto'
import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import { z } from 'zod'
import type { MealSlot, SlotChange, Suggestion, SuggestionId } from '#shared/types/domain'
import { MEAL_SLOTS } from '#shared/utils/constants'
import type { ChefAdvisor, ChefContext } from './advisor'
import { buildSuggestion, isAllowed, ruleAdvisor } from './ruleAdvisor'

/** The suggestions Claude writes; "Que cuisiner maintenant ?" stays with the rules. */
const CLAUDE_SUGGESTIONS = ['protein', 'lighter', 'variety'] as const satisfies readonly SuggestionId[]
const FIRST_WEEKEND_DAY = 5

/**
 * What Claude receives: the week, the recipes it may talk about, and the
 * daily targets. Nothing that identifies the user, and no foods to avoid:
 * recipes containing them are left out before the request.
 */
export interface ChefRequest {
  targets: { kcal: number, protein: number, carbs: number, fat: number } | null
  plan: { day: number, slot: MealSlot, recipe_id: number | null, portions: number }[]
  recipes: {
    id: number
    name: string
    kcal: number
    protein: number
    carbs: number
    fat: number
    time_min: number
    tags: string[]
    /** Chef may put it in the plan (diet and foods to avoid allow it). */
    can_propose: boolean
    /** Short enough for a weekday (Monday to Friday) under the user's limit. */
    weekday_ok: boolean
  }[]
}

export function buildChefRequest(ctx: ChefContext): ChefRequest {
  const planned = new Set(ctx.plan.slots.flatMap((s) => (s.recipeId === null ? [] : [s.recipeId])))
  const recipes = [...ctx.recipes.values()]
    .map((r) => ({ recipe: r, canPropose: isAllowed(r, FIRST_WEEKEND_DAY, ctx) }))
    .filter(({ recipe, canPropose }) => canPropose || planned.has(recipe.id))
    .sort((a, b) => a.recipe.id - b.recipe.id)
    .map(({ recipe: r, canPropose }) => ({
      id: r.id, name: r.name, kcal: r.kcal, protein: r.protein, carbs: r.carbs, fat: r.fat, time_min: r.timeMin, tags: r.tags,
      can_propose: canPropose,
      weekday_ok: canPropose && isAllowed(r, 0, ctx),
    }))
  return {
    targets: ctx.targets ?? null,
    plan: ctx.plan.slots.map((s) => ({ day: s.day, slot: s.slot, recipe_id: s.recipeId, portions: s.portions })),
    recipes,
  }
}

export const ChefAnswerSchema = z.object({
  suggestions: z.array(z.object({
    id: z.enum(CLAUDE_SUGGESTIONS),
    summary: z.string(),
    explanation: z.string(),
    swaps: z.array(z.object({
      day: z.number().int(),
      slot: z.enum(['breakfast', 'lunch', 'dinner']),
      recipe_id: z.number().int(),
    })),
  })),
})
export type ChefAnswer = z.infer<typeof ChefAnswerSchema>
type ClaudeSuggestion = ChefAnswer['suggestions'][number]

/**
 * Claude's suggestion as a real one, or null when any swap is wrong: a meal
 * that isn't planned, a recipe that isn't offered, a weekday recipe that's too
 * long, or a slot swapped twice. The totals are always Mise's own.
 */
function toSuggestion(answer: ClaudeSuggestion, ctx: ChefContext, request: ChefRequest): Suggestion | null {
  const summary = answer.summary.trim()
  const explanation = answer.explanation.trim()
  if (!summary || summary.length > 200) return null
  const offered = new Map(request.recipes.filter((r) => r.can_propose).map((r) => [r.id, r]))
  const seen = new Set<string>()
  const changes: SlotChange[] = []
  for (const swap of answer.swaps) {
    const key = `${swap.day}:${swap.slot}`
    const from = ctx.plan.slots.find((s) => s.day === swap.day && s.slot === swap.slot)?.recipeId
    const to = offered.get(swap.recipe_id)
    if (seen.has(key) || from == null || !to || to.id === from) return null
    if (swap.day < FIRST_WEEKEND_DAY && !to.weekday_ok) return null
    if (!MEAL_SLOTS.includes(swap.slot)) return null
    seen.add(key)
    changes.push({ day: swap.day, slot: swap.slot, fromRecipeId: from, toRecipeId: to.id })
  }
  return buildSuggestion(answer.id, ctx, changes, summary, explanation)
}

/** Claude's suggestions where they hold up, the rules' everywhere else, in the rules' order. */
export function mergeAnswer(answer: ChefAnswer, ctx: ChefContext, request: ChefRequest, rules: Suggestion[]): Suggestion[] {
  return rules.map((rule) => {
    const fromClaude = answer.suggestions.find((s) => s.id === rule.id)
    return (fromClaude && toSuggestion(fromClaude, ctx, request)) ?? rule
  })
}

/** Asks Claude; resolves to null when it declines or its answer can't be read. */
export type ChefModel = (request: ChefRequest) => Promise<ChefAnswer | null>

const SYSTEM = `You are Chef, the cooking assistant of Mise, a French family meal planner.
You receive one person's week (7 days from Monday = 0, three meals a day), the recipes you may talk about, and their daily targets when they have some. Nutrition is per portion; a meal's totals are its recipe's times its portions.

Write exactly three suggestions:
- "protein": weekday dinners that bring too little protein for the targets (about a third of the daily protein per meal), swapped for richer recipes that are not too heavy.
- "lighter": the heaviest weekend meals (Saturday = 5, Sunday = 6), swapped for lighter recipes.
- "variety": lunches or dinners repeated on most days, swapped so the week varies, using only the given recipes.

Rules for swaps:
- Only swap a meal that has a recipe, to a recipe with can_propose true, never to the recipe it already has.
- Monday to Friday (days 0 to 4), only use recipes with weekday_ok true.
- Avoid putting the same recipe twice on one day.
- Propose no swap when nothing is worth changing.

Writing, in French, for the person, with "vous":
- summary: your finding in one short sentence, without numbers of grams, e.g. "Vos dîners de semaine sont vos repas les moins riches en protéines." When there is nothing to change, say so in the summary.
- explanation: one or two sentences on what the swaps change, naming the recipes. Empty when there is no swap.
Do not mention the totals: Mise shows them itself.`

/** The real call: Claude Opus 5.5 (or CHEF_MODEL), structured output, server-side fallback on a decline. */
export function claudeChefModel(client: Anthropic, model: string, timeoutMs: number): ChefModel {
  return async (request) => {
    const response = await client.beta.messages.parse({
      model,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: betaZodOutputFormat(ChefAnswerSchema) },
      system: SYSTEM,
      messages: [{ role: 'user', content: JSON.stringify(request) }],
    }, { timeout: timeoutMs, maxRetries: 0 })
    if (response.stop_reason === 'refusal') return null
    return response.parsed_output ?? null
  }
}

export interface ClaudeAdvisorOptions {
  ask: ChefModel
  /** Answers when Claude can't, and writes the suggestions Claude doesn't. */
  fallback?: ChefAdvisor
  timeoutMs?: number
  /** How many answers are kept in memory, the oldest dropped first. */
  cacheSize?: number
  onError?: (error: unknown) => void
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Chef: no answer from Claude after ${ms} ms`)), ms)
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

/**
 * Chef on Claude. The same request always gets the same answer from memory,
 * and requests already on their way are shared, so Claude is only asked again
 * when the week, the recipes or the targets change.
 */
export function createClaudeAdvisor(options: ClaudeAdvisorOptions): ChefAdvisor {
  const { ask, fallback = ruleAdvisor, timeoutMs = 30_000, cacheSize = 200, onError = () => {} } = options
  const answers = new Map<string, ChefAnswer>()
  const pending = new Map<string, Promise<ChefAnswer | null>>()

  async function answerFor(request: ChefRequest): Promise<ChefAnswer | null> {
    const key = createHash('sha256').update(JSON.stringify(request)).digest('hex')
    const known = answers.get(key)
    if (known) return known
    let call = pending.get(key)
    if (!call) {
      call = withTimeout(ask(request), timeoutMs)
        .then((answer) => {
          if (answer) {
            answers.set(key, answer)
            if (answers.size > cacheSize) answers.delete(answers.keys().next().value!)
          }
          return answer
        })
        .catch((error: unknown) => {
          onError(error)
          return null
        })
        .finally(() => pending.delete(key))
      pending.set(key, call)
    }
    return call
  }

  return {
    async suggestions(ctx) {
      const rules = await fallback.suggestions(ctx)
      const request = buildChefRequest(ctx)
      const answer = await answerFor(request)
      return answer ? mergeAnswer(answer, ctx, request, rules) : rules
    },
  }
}
