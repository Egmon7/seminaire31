<script>
  import { enhance } from '$app/forms';
  import NewPasswordFields from '#lib/components/NewPasswordFields.svelte';
  import { formUx } from '#lib/forms.svelte.js';

  let { data, form } = $props();
  const e = $derived(form?.errors ?? {});
  const ux = formUx();
</script>

<svelte:head><title>Nouveau mot de passe — MELA-31</title></svelte:head>

<div class="auth-card">
  <h1 class="auth-card__title">Nouveau mot de passe</h1>

  {#if !data.valid || form?.expired}
    <p class="auth-card__sub">Ce lien n'est plus valable. Il a peut-être déjà été utilisé ou a expiré (il est valable une heure).</p>
    <a href="/mot-de-passe-oublie" class="btn-primary btn-block">Demander un nouveau lien</a>
  {:else}
    <p class="auth-card__sub">Choisis un nouveau mot de passe. Tu seras déconnecté de tous tes appareils.</p>

    <form method="POST" class="form" novalidate oninput={ux.oninput} use:enhance={ux.submit}>
      <input type="hidden" name="token" value={data.token} />
      <NewPasswordFields label="Nouveau mot de passe" error={ux.error(e, 'password')} confirmError={ux.error(e, 'confirm')} />
      <button class="btn-primary btn-block" disabled={ux.sending}>{ux.sending ? 'Enregistrement…' : 'Enregistrer'}</button>
    </form>
  {/if}
</div>
