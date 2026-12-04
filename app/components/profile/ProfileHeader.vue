<script setup lang="ts">
import { ageOn, todayIso } from '#shared/utils/targets'

/** The profile page's title: the user's initial and first name, then age, e-mail and role. */
const props = defineProps<{ birthDate: string | null }>()

const { user, initial, isAdmin } = useAccount()

const meta = computed(() => [
  props.birthDate ? `${ageOn(props.birthDate, todayIso())} ans` : null,
  user.value?.email,
  isAdmin.value ? 'administrateur de la famille' : null,
].filter(Boolean).join(' · '))
</script>

<template>
  <header class="flex items-center gap-4 md:gap-6">
    <span
      aria-hidden="true"
      class="flex size-12 shrink-0 items-center justify-center rounded-sm bg-inverted font-display text-xl leading-none tracking-[0.08em] text-inverted md:size-18 md:text-[28px]"
    >{{ initial }}</span>
    <div class="flex min-w-0 flex-col gap-1 md:gap-2">
      <AppEyebrow class="max-md:hidden">Mon compte</AppEyebrow>
      <h1 class="text-[28px] font-medium leading-[1.15] tracking-[-0.01em] md:text-5xl md:leading-[1.1]">{{ user?.name ?? 'Mon profil' }}</h1>
      <p class="text-[13px] leading-[1.4] text-muted md:text-[15px]">{{ meta }}</p>
    </div>
  </header>
</template>
