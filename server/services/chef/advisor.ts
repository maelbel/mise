import type { DailyTargets, Ingredient, Recipe, Suggestion, WeekPlan } from '#shared/types/domain'

/** What Chef must respect when it proposes a recipe. */
export interface ChefPreferences {
  /** Every recipe proposed must list each of these diets. */
  diet: string[]
  /** Recipes with an ingredient whose name contains one of these are never proposed. */
  avoid: string[]
  /** Longest cooking time for a weekday meal; null = no limit. */
  weekdayMaxMinutes: number | null
}

export interface ChefContext {
  plan: WeekPlan
  recipes: ReadonlyMap<number, Recipe>
  ingredients: ReadonlyMap<number, Ingredient>
  /** The user's daily targets, when their profile has them. */
  targets?: DailyTargets | null
  preferences?: ChefPreferences
}

/**
 * Source of Chef's suggestions: the built-in rules (ruleAdvisor), or Claude
 * when ANTHROPIC_API_KEY is set (claudeAdvisor, which falls back on the rules).
 * The API and the screens don't depend on which one answers.
 */
export interface ChefAdvisor {
  suggestions(ctx: ChefContext): Promise<Suggestion[]>
}
