<script setup lang="ts">
/** Light, dark, or the device's setting. Remembered by this browser only. */
const colorMode = useColorMode()

const CHOICES = [
  { value: 'system', label: 'Système' },
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
]
</script>

<template>
  <section class="flex flex-col gap-4 border-t border-default pt-6" aria-labelledby="pf-appearance">
    <AppEyebrow class="-mb-2">Affichage</AppEyebrow>
    <h2 id="pf-appearance" class="text-xl font-medium leading-[1.3]">Apparence</h2>
    <!-- The saved choice is only known in the browser: render it there. -->
    <ClientOnly>
      <div class="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="pf-appearance">
        <AppToggle v-for="c in CHOICES" :key="c.value" radio :pressed="colorMode.preference === c.value" @click="colorMode.preference = c.value">{{ c.label }}</AppToggle>
      </div>
    </ClientOnly>
    <p class="text-sm text-muted">« Système » suit le réglage de votre appareil. Le choix vaut pour ce navigateur.</p>
  </section>
</template>
