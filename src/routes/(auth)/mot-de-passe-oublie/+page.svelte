<script>
  import { enhance } from '$app/forms';
  import Field from '#lib/components/Field.svelte';
  import { formUx } from '#lib/forms.svelte.js';
  import { checkEmail } from '#lib/validation.js';

  let { form } = $props();
  const ux = formUx();
</script>

<svelte:head><title>Mot de passe oublié — MELA-31</title></svelte:head>

<div class="auth-card">
  <h1 class="auth-card__title">Mot de passe oublié</h1>

  {#if form?.sent}
    <p class="auth-card__sub">Si un compte existe avec l'adresse <strong>{form.email}</strong>, tu vas recevoir un lien pour choisir un nouveau mot de passe. Le lien est valable une heure.</p>
    <p class="notice">Pense à regarder dans tes courriers indésirables (spam).</p>
    {#if form.devLink}
      <div class="notice notice--dev">
        <p><strong>Mode développement — l'e-mail n'est pas parti.</strong></p>
        {#if form.devReason}<p class="dev-reason">{form.devReason}</p>{/if}
        <p><a href={form.devLink} data-sveltekit-reload>Ouvrir le lien de réinitialisation</a></p>
      </div>
    {/if}
    <p class="auth-card__alt"><a href="/connexion">Retour à la connexion</a></p>
  {:else}
    <p class="auth-card__sub">Indique l'adresse e-mail de ton compte. Nous t'enverrons un lien pour choisir un nouveau mot de passe.</p>

    <form method="POST" class="form" novalidate oninput={ux.oninput} use:enhance={ux.submit}>
      <Field label="Adresse e-mail" name="email" type="email" inputmode="email" value={form?.email ?? ''}
        error={ux.error({ email: form?.error }, 'email')} validate={checkEmail}
        required autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="254" />
      <button class="btn-primary btn-block" disabled={ux.sending}>{ux.sending ? 'Envoi…' : 'Envoyer le lien'}</button>
    </form>

    <p class="auth-card__alt">Tu t'en souviens&nbsp;? <a href="/connexion">Se connecter</a></p>
  {/if}
</div>
