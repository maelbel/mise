<script setup lang="ts">
/** What Chef is doing while it has no suggestions to show: thinking, or failed. */
const chefStore = useChefStore()
</script>

<template>
  <p v-if="chefStore.loading" class="flex items-center gap-2 text-sm text-muted" role="status">
    <UIcon name="i-mise-loading" class="size-4 shrink-0 animate-spin" aria-hidden="true" />Chef réfléchit…
  </p>
  <p v-else-if="chefStore.failed" class="text-sm text-muted" role="status">Chef n’a pas pu répondre. Rechargez la page pour réessayer.</p>
</template>
