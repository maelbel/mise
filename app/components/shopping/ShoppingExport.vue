<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import type { ShoppingList } from '#shared/types/domain'
import { shoppingListText } from '#shared/utils/shopping'

/** The Courses page's "Exporter" menu: copy the list, share it from a phone, or print it. */
const props = defineProps<{ list: ShoppingList, disabled?: boolean }>()

/** Only where the browser can share (mostly phones); known once mounted. */
const canShare = ref(false)
onMounted(() => {
  canShare.value = typeof navigator.share === 'function'
})

const feedback = ref('')
let clearFeedback: ReturnType<typeof setTimeout> | undefined

function say(message: string): void {
  feedback.value = message
  clearTimeout(clearFeedback)
  clearFeedback = setTimeout(() => (feedback.value = ''), 3000)
}
onBeforeUnmount(() => clearTimeout(clearFeedback))

async function copy(): Promise<void> {
  try {
    await navigator.clipboard.writeText(shoppingListText(props.list))
    say('Liste copiée')
  } catch {
    say('Copie impossible')
  }
}

async function share(): Promise<void> {
  try {
    await navigator.share({ title: 'Liste de courses', text: shoppingListText(props.list) })
  } catch {
    // Closing the share sheet also lands here: nothing to report.
  }
}

const items = computed<DropdownMenuItem[]>(() => [
  { label: 'Copier la liste', onSelect: copy },
  ...(canShare.value ? [{ label: 'Partager', onSelect: share }] : []),
  { label: 'Imprimer', onSelect: () => window.print() },
])
</script>

<template>
  <UDropdownMenu :items="items" :disabled="disabled" :content="{ align: 'start' }" :ui="{ content: 'rounded-sm ring-default', item: 'min-h-11 text-[15px]' }">
    <UButton :label="feedback || 'Exporter'" trailing-icon="i-mise-chevron-down" :disabled="disabled" />
  </UDropdownMenu>
  <span class="sr-only" role="status">{{ feedback }}</span>
</template>
