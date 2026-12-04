import Anthropic from '@anthropic-ai/sdk'
import type { Suggestion } from '#shared/types/domain'
import { indexById } from '#shared/utils/nutrition'
import { loadChefConfig } from '../utils/config'
import type { Db } from '../utils/db'
import type { ChefAdvisor } from './chef/advisor'
import { claudeChefModel, createClaudeAdvisor } from './chef/claudeAdvisor'
import { ruleAdvisor } from './chef/ruleAdvisor'
import { listIngredients } from './ingredientService'
import { getWeekPlan } from './planService'
import { getProfile } from './profileService'
import { listRecipes } from './recipeService'

const CLAUDE_TIMEOUT_MS = 30_000
let defaultAdvisor: ChefAdvisor | undefined

/** Claude when ANTHROPIC_API_KEY is set, the built-in rules otherwise. Made once per server. */
export function chefAdvisor(): ChefAdvisor {
  if (!defaultAdvisor) {
    const { apiKey, model } = loadChefConfig()
    defaultAdvisor = apiKey
      ? createClaudeAdvisor({
          ask: claudeChefModel(new Anthropic({ apiKey }), model, CLAUDE_TIMEOUT_MS),
          timeoutMs: CLAUDE_TIMEOUT_MS,
          onError: (error) => console.warn('[chef] Claude unavailable, using the rules:', error instanceof Error ? error.message : error),
        })
      : ruleAdvisor
  }
  return defaultAdvisor
}

export async function getSuggestions(db: Db, userId: number, weekStart: string, advisor: ChefAdvisor = chefAdvisor()): Promise<Suggestion[]> {
  const [plan, recipes, ingredients, { profile, targets }] = await Promise.all([
    getWeekPlan(db, userId, weekStart),
    listRecipes(db, userId),
    listIngredients(db, userId),
    getProfile(db, userId),
  ])
  return advisor.suggestions({
    plan,
    recipes: indexById(recipes),
    ingredients: indexById(ingredients),
    targets,
    preferences: { diet: profile.diet, avoid: profile.avoid, weekdayMaxMinutes: profile.weekdayMaxMinutes },
  })
}
