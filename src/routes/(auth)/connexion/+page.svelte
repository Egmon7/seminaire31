<script>
  import { page } from '$app/state';
  import { enhance } from '$app/forms';
  import Field from '#lib/components/Field.svelte';
  import PasswordField from '#lib/components/PasswordField.svelte';
  import CheckInbox from '#lib/components/CheckInbox.svelte';
  import { formUx } from '#lib/forms.svelte.js';

  let { data, form } = $props();
  const e = $derived(form?.errors ?? {});
  const ux = formUx();
</script>

<svelte:head>
  <title>Se connecter — MELA-31</title>
  <meta name="description" content="Connecte-toi à MELA-31 pour envoyer ta photo du jour et suivre le classement du séminaire MELA 31." />
  <link rel="canonical" href="{page.url.origin}/connexion" />
</svelte:head>

<div class="auth-card">
  {#if form?.unverified || form?.sent}
  <h1 class="auth-card__title">Confirme ton adresse e-mail</h1>
  {#if form.unverified}<p class="notice notice--error" role="alert">Ton compte n'est pas encore activé.</p>{/if}
  <CheckInbox email={form.email} devLink={form.devLink} devReason={form.devReason} resent={form.resent} message={form.message} action="?/renvoyer" />
  {:else}
  <h1 class="auth-card__title">Se connecter</h1>
  <p class="auth-card__sub">
    {#if data.suite === '/publier'}Connecte-toi pour envoyer ta photo du jour.
    {:else}Content de te revoir. Connecte-toi avec ton e-mail ou ton numéro de téléphone.{/if}
  </p>

  {#if data.confirmed && !form}<p class="notice notice--ok" role="status">Ton adresse e-mail est confirmée. Tu peux maintenant te connecter.</p>{/if}
  {#if data.reset && !form}<p class="notice notice--ok" role="status">Ton mot de passe a été modifié. Tu peux te connecter.</p>{/if}
  {#if form?.message && !ux.touched}<p class="notice notice--error" role="alert">{form.message}</p>{/if}

  <form method="POST" action="?/entrer" class="form" novalidate oninput={ux.oninput} use:enhance={ux.submit}>
    <Field label="E-mail ou téléphone" name="identifiant" value={form?.identifiant ?? ''} error={ux.error(e, 'identifiant')}
      required autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="254" />

    <div>
      <PasswordField label="Mot de passe" error={ux.error(e, 'password')} />
      <a href="/mot-de-passe-oublie" class="form__link">Mot de passe oublié&nbsp;?</a>
    </div>

    <button class="btn-primary btn-block" disabled={ux.sending}>{ux.sending ? 'Connexion…' : 'Se connecter'}</button>
  </form>

  <p class="auth-card__alt">Pas encore de compte&nbsp;? <a href={data.suite ? `/inscription?suite=${encodeURIComponent(data.suite)}` : '/inscription'}>Créer un compte</a></p>
  {/if}
</div>
