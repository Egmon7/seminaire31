<script>
  import { page } from '$app/state';
  import { enhance } from '$app/forms';
  import Field from '#lib/components/Field.svelte';
  import NewPasswordFields from '#lib/components/NewPasswordFields.svelte';
  import CheckInbox from '#lib/components/CheckInbox.svelte';
  import { formUx } from '#lib/forms.svelte.js';
  import { checkName, checkPhone, checkEmail, phoneChars } from '#lib/validation.js';

  let { data, form } = $props();
  const v = $derived(form?.values ?? {});
  const e = $derived(form?.errors ?? {});
  const ux = formUx();
</script>

<svelte:head>
  <title>Créer un compte — MELA-31</title>
  <meta name="description" content="Crée ton compte MELA-31 pour participer au séminaire MELA 31 de décembre à Kinshasa et apparaître dans le classement." />
  <link rel="canonical" href="{page.url.origin}/inscription" />
</svelte:head>

<div class="auth-card">
  {#if form?.sent}
  <h1 class="auth-card__title">Vérifie ta boîte mail</h1>
  <CheckInbox email={form.email} devLink={form.devLink} devReason={form.devReason} resent={form.resent} message={form.message} action="?/renvoyer" />
  {:else if data.closed}
  <h1 class="auth-card__title">Inscriptions fermées</h1>
  <p class="auth-card__sub">Les inscriptions sont fermées pour le moment. Si tu as déjà un compte, tu peux te connecter.</p>
  <a href="/connexion" class="btn-primary btn-block">Se connecter</a>
  {:else}
  <h1 class="auth-card__title">Créer un compte</h1>
  <p class="auth-card__sub">Rejoins la communauté du séminaire MELA&nbsp;31 et partage tes moments de décembre.</p>

  {#if form?.message && !ux.touched}<p class="notice notice--error" role="alert">{form.message}</p>{/if}

  <form method="POST" action="?/creer" class="form" novalidate oninput={ux.oninput} use:enhance={ux.submit}>
    <div class="form__row">
      <Field label="Nom" name="nom" value={v.nom ?? ''} error={ux.error(e, 'nom')} validate={(x) => checkName(x, 'nom')}
        required autocomplete="family-name" maxlength="50" />
      <Field label="Prénom" name="prenom" value={v.prenom ?? ''} error={ux.error(e, 'prenom')} validate={(x) => checkName(x, 'prénom')}
        required autocomplete="given-name" maxlength="50" />
    </div>

    <Field label="Numéro de téléphone" name="telephone" type="tel" inputmode="tel" value={v.telephone ?? ''}
      error={ux.error(e, 'telephone')} validate={checkPhone} filter={phoneChars}
      hint="Chiffres uniquement. Ex. : 0814382782 ou +243…" required autocomplete="tel" maxlength="16" />

    <Field label="Adresse e-mail" name="email" type="email" inputmode="email" value={v.email ?? ''}
      error={ux.error(e, 'email')} validate={checkEmail}
      required autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="254" />

    <NewPasswordFields error={ux.error(e, 'password')} confirmError={ux.error(e, 'confirm')} />

    <button class="btn-primary btn-block" disabled={ux.sending}>{ux.sending ? 'Création du compte…' : 'Créer mon compte'}</button>
  </form>

  <p class="auth-card__alt">Déjà membre ? <a href="/connexion">Se connecter</a></p>
  {/if}
</div>
