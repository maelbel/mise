<script setup lang="ts">
import { PASSWORD_MIN_LENGTH } from '#shared/utils/password'

/** The rules a new password must meet, ticked off as it is typed. */
const props = defineProps<{ password: string, confirm: string }>()

const rules = computed(() => [
  { label: `Au moins ${PASSWORD_MIN_LENGTH} caractères`, met: props.password.length >= PASSWORD_MIN_LENGTH },
  { label: 'Les deux mots de passe correspondent', met: props.password.length > 0 && props.password === props.confirm },
])
</script>

<template>
  <ul class="m-0 flex list-none flex-col gap-2 p-0 text-sm text-muted" aria-label="Règles du mot de passe">
    <li v-for="rule in rules" :key="rule.label" class="flex items-center gap-2" :class="{ 'text-default': rule.met }">
      <UIcon :name="rule.met ? 'i-mise-check' : 'i-mise-minus'" class="size-4 shrink-0" aria-hidden="true" />
      {{ rule.label }}
      <span class="sr-only">{{ rule.met ? ' : respectée' : ' : pas encore respectée' }}</span>
    </li>
  </ul>
</template>
