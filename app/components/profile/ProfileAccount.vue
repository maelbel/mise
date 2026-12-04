<script setup lang="ts">
import { PASSWORD_MIN_LENGTH, passwordProblem } from '#shared/utils/password'

/** The profile's Compte tab: login e-mail, password change, family and logout. */
const { user, isAdmin, logout, refresh } = useAccount()

const pw = reactive({ open: false, current: '', next: '', again: '', error: '', done: '', busy: false })

async function changePassword(): Promise<void> {
  pw.error = !pw.current ? 'Saisissez votre mot de passe actuel.' : (passwordProblem(pw.next) ?? (pw.next === pw.again ? '' : 'Les deux nouveaux mots de passe ne correspondent pas.'))
  if (pw.error) return
  pw.busy = true
  try {
    await $fetch('/api/auth/password', { method: 'POST', body: { currentPassword: pw.current, newPassword: pw.next } })
    await refresh()
    Object.assign(pw, { open: false, current: '', next: '', again: '', done: 'Mot de passe modifié. Vos autres appareils devront se reconnecter.' })
  } catch (e) {
    pw.error = (e as { statusMessage?: string }).statusMessage ?? 'Impossible de changer le mot de passe.'
  } finally {
    pw.busy = false
  }
}
</script>

<template>
  <section class="flex flex-col gap-4 border-t border-default pt-6" aria-labelledby="pf-account">
    <AppEyebrow class="-mb-2">Compte</AppEyebrow>
    <h2 id="pf-account" class="text-xl font-medium leading-[1.3]">Connexion</h2>
    <dl class="m-0 flex flex-wrap justify-between gap-4 text-sm">
      <dt class="text-muted">E-mail de connexion</dt>
      <dd class="m-0 font-mono">{{ user?.email }}</dd>
    </dl>
    <UAlert v-if="pw.done" role="status" :title="pw.done" />
    <UButton v-if="!pw.open" label="Changer le mot de passe" class="self-start" @click="pw.open = true; pw.done = ''" />
    <form v-else class="flex flex-col gap-4 rounded-sm bg-muted p-4" novalidate @submit.prevent="changePassword">
      <UFormField label="Mot de passe actuel">
        <UInput v-model="pw.current" class="w-full" type="password" autocomplete="current-password" />
      </UFormField>
      <UFormField :label="`Nouveau mot de passe (${PASSWORD_MIN_LENGTH} caractères ou plus)`">
        <UInput v-model="pw.next" class="w-full" type="password" autocomplete="new-password" />
      </UFormField>
      <UFormField label="Confirmez-le">
        <UInput v-model="pw.again" class="w-full" type="password" autocomplete="new-password" />
      </UFormField>
      <UAlert v-if="pw.error" color="error" role="alert" :title="pw.error" />
      <div class="flex flex-wrap gap-2">
        <UButton type="submit" variant="solid" label="Enregistrer" :disabled="pw.busy" />
        <UButton label="Annuler" @click="pw.open = false; pw.error = ''" />
      </div>
    </form>
    <div class="flex flex-wrap gap-2">
      <UButton v-if="isAdmin" to="/family" label="Gérer la famille" trailing-icon="i-mise-chevron-right" />
      <UButton icon="i-mise-logout" label="Se déconnecter" @click="logout" />
    </div>
    <p v-if="isAdmin" class="text-sm text-muted">Vous êtes administrateur : vous gérez les comptes, sans accès aux repas ni aux profils des autres.</p>
  </section>
</template>
