<script setup lang="ts">
/**
 * Chef's first suggestion on the phone's week screen: one line that unfolds
 * into the swaps and a button to apply them. Hidden when Chef has nothing to change.
 */
const chefStore = useChefStore()
const { busy, error, apply: applySuggestion } = useApplySuggestion()

const open = ref(false)
const detailsId = useId()

/** The tip once unfolded: the summary is already on the line above, so the text goes on from there. */
const details = computed(() => {
  const tip = chefStore.tip
  return tip && { ...tip, text: tip.text.slice(tip.summary.length).trim() || tip.text }
})

async function apply(): Promise<void> {
  const tip = chefStore.tip
  if (tip && await applySuggestion(tip)) open.value = false
}
</script>

<template>
  <p v-if="chefStore.loading" class="flex min-h-11 items-center gap-2 py-2 text-sm text-muted" role="status">
    <AppEyebrow as="span" class="shrink-0">Chef</AppEyebrow>Chef réfléchit…
  </p>
  <section v-else-if="chefStore.tip" class="flex flex-col" aria-label="Suggestion de Chef">
    <UButton
      variant="ghost"
      class="min-h-11 gap-2 rounded-none px-0 py-2 text-left text-default hover:bg-transparent"
      :aria-expanded="open"
      :aria-controls="detailsId"
      @click="open = !open"
    >
      <AppEyebrow as="span" class="shrink-0">Chef</AppEyebrow>
      <span class="grow text-sm font-normal leading-[1.4]">{{ chefStore.tip.summary }}</span>
      <UIcon :name="open ? 'i-mise-chevron-up' : 'i-mise-chevron-down'" class="size-4 shrink-0" aria-hidden="true" />
    </UButton>
    <div v-if="open && details" :id="detailsId" class="flex flex-col gap-2 pb-4">
      <SuggestionView :suggestion="details" :busy="busy" dismissible @apply="apply" @dismiss="open = false" />
      <UAlert v-if="error" color="error" role="alert" :title="error" />
      <AppLink to="/chef" class="inline-flex min-h-11 items-center self-start text-[15px]">Ouvrir la page Chef</AppLink>
    </div>
  </section>
</template>
