import type { Suggestion } from '#shared/types/domain'

/** Applies a Chef suggestion to the week, with its busy state and error message. */
export function useApplySuggestion() {
  const planStore = usePlanStore()
  const busy = ref(false)
  const error = ref('')

  /** Resolves to whether the changes were applied. */
  async function apply(suggestion: Suggestion): Promise<boolean> {
    busy.value = true
    error.value = ''
    try {
      await planStore.applyChanges(suggestion.changes, `Chef a appliqué ${plural(suggestion.changes.length, 'changement')}`)
      return true
    } catch {
      error.value = 'Impossible d’appliquer les changements. Réessayez.'
      return false
    } finally {
      busy.value = false
    }
  }

  return { busy, error, apply }
}
