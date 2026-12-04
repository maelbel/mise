import type { Suggestion, SuggestionId } from '#shared/types/domain'

export const useChefStore = defineStore('chef', () => {
  const api = useApi()
  const suggestions = ref<Suggestion[]>([])
  /** Chef is working out its suggestions (with Claude, that can take a few seconds). */
  const loading = ref(false)
  /** The last request failed: nothing to show. */
  const failed = ref(false)
  let latest = 0

  function byId(id: SuggestionId): Suggestion | undefined {
    return suggestions.value.find((s) => s.id === id)
  }

  /** The first suggestion that would change the plan, shown as a tip on the week page. */
  const tip = computed(() => suggestions.value.find((s) => s.changes.length > 0) ?? null)

  /**
   * Asks Chef again. The previous suggestions go at once: they were made for a
   * plan that may have changed, and applying them could undo that change.
   * Only the latest request's answer is kept.
   */
  async function load(week: string): Promise<void> {
    const request = ++latest
    suggestions.value = []
    loading.value = true
    failed.value = false
    try {
      const result = await api<Suggestion[]>('/api/chef/suggestions', { query: { week } })
      if (request === latest) suggestions.value = result
    } catch (error) {
      if (request === latest) failed.value = true
      throw error
    } finally {
      if (request === latest) loading.value = false
    }
  }

  /** Loads in the background: pages show at once, and Chef's parts fill in when it answers. */
  function refresh(week: string): void {
    load(week).catch(() => {})
  }

  return { suggestions, loading, failed, tip, byId, load, refresh }
})
