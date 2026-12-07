<script>
  import { enhance } from '$app/forms';
  import Field from '#lib/components/Field.svelte';
  import PasswordField from '#lib/components/PasswordField.svelte';
  import NewPasswordFields from '#lib/components/NewPasswordFields.svelte';
  import Avatar from '#lib/components/Avatar.svelte';
  import { formUx } from '#lib/forms.svelte.js';
  import { checkName, checkPhone, checkPseudo, checkEmail, phoneChars, BIO_MAX } from '#lib/validation.js';
  import { compressImage } from '#lib/images.js';
  import { isAdmin } from '#lib/roles.js';

  let { data, form } = $props();
  const p = $derived(form?.profil?.values ?? data.profile);
  const pe = $derived(form?.profil?.errors ?? {});
  const ee = $derived(form?.email?.errors ?? {});
  const me = $derived(form?.mdp?.errors ?? {});
  const profil = formUx();
  const mail = formUx();
  const mdp = formUx();

  let bio = $state('');
  $effect.pre(() => { bio = p.bio ?? ''; });

  let photoForm;
  let pending = null;
  let preview = $state(null);
  let photoSending = $state(false);
  let photoError = $state('');

  async function pickPhoto(ev) {
    photoError = '';
    const input = ev.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file || photoSending) return;
    if (file.type && !file.type.startsWith('image/')) { photoError = 'Choisis une image (JPG, PNG…).'; return; }
    if (file.size > 25 * 1024 * 1024) { photoError = 'Cette photo est trop lourde (25 Mo maximum).'; return; }
    photoSending = true;
    pending = await compressImage(file, { maxSize: 1024, quality: 0.85 });
    if (preview) URL.revokeObjectURL(preview);
    preview = URL.createObjectURL(pending);
    photoForm.requestSubmit();
  }
  const photoSubmit = ({ formData, cancel }) => {
    if (!pending) { photoSending = false; return cancel(); }
    formData.set('photo', pending, pending.name);
    pending = null;
    return async ({ result, update }) => {
      if (result.type === 'error') photoError = 'L’envoi a échoué. Vérifie ta connexion et réessaie.';
      await update({ reset: false });
      photoSending = false;
      if (preview) { URL.revokeObjectURL(preview); preview = null; }
    };
  };
  const shownPhoto = $derived(preview ? { ...data.profile, avatarUrl: null } : data.profile);
</script>

<svelte:head><title>Mon profil — MELA-31</title></svelte:head>

<div class="app-page">
  <h1 class="app-title">Mon profil</h1>

  <section class="section setting setting--first">
    <div class="setting__head">
      <h2 class="section__title">Photo de profil</h2>
      <p class="setting__desc">Elle apparaît sur la carte, dans le classement et sur ton profil.</p>
    </div>
    <div class="photo">
      <div class="photo__img" class:busy={photoSending}>
        {#if preview}<img src={preview} alt="" class="photo__preview" />{:else}<Avatar user={shownPhoto} px={72} />{/if}
      </div>
      <div class="photo__actions">
        <form method="POST" action="?/photo" enctype="multipart/form-data" bind:this={photoForm} use:enhance={photoSubmit}>
          <label class="btn-secondary" class:disabled={!data.photosEnabled || photoSending}>
            <input type="file" accept="image/*" onchange={pickPhoto} disabled={!data.photosEnabled} />
            {photoSending ? 'Envoi…' : data.profile.avatarUrl ? 'Changer la photo' : 'Ajouter une photo'}
          </label>
        </form>
        {#if data.profile.avatarUrl && !photoSending}
          <form method="POST" action="?/retirerPhoto" use:enhance>
            <button class="link-btn">Retirer</button>
          </form>
        {/if}
      </div>
    </div>
    {#if !data.photosEnabled}<p class="field__hint">L'envoi de photos sera activé dès que Cloudinary sera configuré.</p>{/if}
    {#if photoError || form?.photo?.error}<p class="field__error" role="alert">{photoError || form.photo.error}</p>{/if}
    {#if form?.photo?.saved}<p class="field__ok" role="status">Photo mise à jour.</p>{/if}
  </section>

  <section class="section setting">
    <div class="setting__head">
      <h2 class="section__title">Informations</h2>
      <p class="setting__desc">Ton nom, ton pseudo et ta bio sont visibles par les membres. Ton numéro reste privé.</p>
    </div>
    {#if form?.profil?.saved && !profil.touched}<p class="notice notice--ok" role="status">Modifications enregistrées.</p>{/if}
    <form method="POST" action="?/profil" class="form" novalidate oninput={profil.oninput} use:enhance={profil.submit}>
      <div class="form__row">
        <Field label="Nom" name="nom" value={p.nom} error={profil.error(pe, 'nom')} validate={(x) => checkName(x, 'nom')}
          required autocomplete="family-name" maxlength="50" />
        <Field label="Prénom" name="prenom" value={p.prenom} error={profil.error(pe, 'prenom')} validate={(x) => checkName(x, 'prénom')}
          required autocomplete="given-name" maxlength="50" />
      </div>
      <Field label="Pseudonyme (facultatif)" name="pseudo" value={p.pseudo ?? ''} error={profil.error(pe, 'pseudo')} validate={checkPseudo}
        hint="Ex. : ruth.k — 3 à 20 caractères." autocomplete="nickname" autocapitalize="off" spellcheck="false" maxlength="21" />
      <div class="field" class:has-error={!!profil.error(pe, 'bio')}>
        <label for="f-bio">Bio (facultatif)</label>
        <textarea id="f-bio" name="bio" rows="2" maxlength={BIO_MAX} bind:value={bio} placeholder="Une phrase sur toi"></textarea>
        {#if profil.error(pe, 'bio')}<p class="field__error">{profil.error(pe, 'bio')}</p>{:else}<p class="field__hint count">{bio.length}/{BIO_MAX}</p>{/if}
      </div>
      <Field label="Numéro de téléphone" name="telephone" type="tel" inputmode="tel" value={p.telephone}
        error={profil.error(pe, 'telephone')} validate={checkPhone} filter={phoneChars} required autocomplete="tel" maxlength="16" />
      <button class="btn-primary" disabled={profil.sending}>{profil.sending ? 'Enregistrement…' : 'Enregistrer'}</button>
    </form>
  </section>

  <section class="section setting">
    <div class="setting__head">
      <h2 class="section__title">Adresse e-mail</h2>
      <p class="setting__desc">Actuelle : <strong>{data.profile.email}</strong>. La nouvelle adresse sera utilisée après avoir cliqué sur le lien reçu.</p>
    </div>
    {#if data.emailChanged && !form}<p class="notice notice--ok" role="status">Ton adresse e-mail a été modifiée.</p>{/if}
    {#if form?.email?.sent && !mail.touched}
      <p class="notice notice--ok" role="status">Lien envoyé à <strong>{form.email.sent}</strong>. Ouvre-le pour confirmer le changement (pense aux spams).</p>
      {#if form.email.devLink}
        <div class="notice notice--dev">
          <p><strong>Mode développement — l'e-mail n'est pas parti.</strong></p>
          {#if form.email.devReason}<p class="dev-reason">{form.email.devReason}</p>{/if}
          <p><a href={form.email.devLink} data-sveltekit-reload>Ouvrir le lien de confirmation</a></p>
        </div>
      {/if}
    {/if}
    {#key form?.email?.sent}
      <form method="POST" action="?/email" class="form" novalidate oninput={mail.oninput} use:enhance={mail.submit}>
        <Field label="Nouvelle adresse e-mail" name="email" type="email" inputmode="email" value={form?.email?.value ?? ''}
          error={mail.error(ee, 'email')} validate={checkEmail} required autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="254" />
        <PasswordField label="Mot de passe actuel" name="motdepasse" error={mail.error(ee, 'motdepasse')} autocomplete="current-password" />
        <button class="btn-primary" disabled={mail.sending}>{mail.sending ? 'Envoi…' : 'Changer d’adresse'}</button>
      </form>
    {/key}
  </section>

  <section class="section setting">
    <div class="setting__head">
      <h2 class="section__title">Mot de passe</h2>
      <p class="setting__desc">8 caractères minimum. Tes autres appareils seront déconnectés.</p>
    </div>
    {#if form?.mdp?.saved && !mdp.touched}<p class="notice notice--ok" role="status">Mot de passe modifié.</p>{/if}
    {#key form?.mdp?.saved}
      <form method="POST" action="?/motdepasse" class="form" novalidate oninput={mdp.oninput} use:enhance={mdp.submit}>
        <PasswordField label="Mot de passe actuel" name="current" error={mdp.error(me, 'current')} autocomplete="current-password" />
        <NewPasswordFields label="Nouveau mot de passe" error={mdp.error(me, 'password')} confirmError={mdp.error(me, 'confirm')} />
        <button class="btn-primary" disabled={mdp.sending}>{mdp.sending ? 'Modification…' : 'Changer le mot de passe'}</button>
      </form>
    {/key}
  </section>

  <section class="section setting">
    <div class="setting__head">
      <h2 class="section__title">Position</h2>
      <p class="setting__desc">Tu choisis de partager ton quartier au moment de publier. Il reste sur la carte 2&nbsp;h, puis disparaît. Tu peux le réactiver quand tu veux.</p>
    </div>
  </section>

  <div class="footer-actions">
    {#if isAdmin(data.user)}<a href="/admin" class="btn-secondary">Administration</a>{/if}
    <form method="POST" action="/deconnexion">
      <button class="btn-secondary btn-block">Se déconnecter</button>
    </form>
  </div>
</div>

<style>
  .setting{padding-top:2rem;border-top:1px solid var(--line)}
  .setting--first{padding-top:1.25rem;border-top:none}
  .setting__desc{margin-top:.3rem;color:var(--muted);font-size:.92rem;line-height:1.55}
  .setting__desc strong{color:var(--ink);font-weight:500;word-break:break-all}
  .setting .form{margin-top:1.25rem}
  .setting .form .btn-primary{justify-self:start}
  .setting > .field__hint,.setting > .field__error,.setting > .field__ok{margin-top:.75rem}

  .photo{margin-top:1.25rem;display:flex;align-items:center;gap:1.1rem}
  .photo__img{position:relative;width:72px;height:72px;flex-shrink:0}
  .photo__img.busy::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:2px solid var(--line-strong);border-top-color:var(--ink);animation:spin .8s linear infinite}
  @keyframes spin{to{transform:rotate(360deg)}}
  .photo__preview{width:72px;height:72px;border-radius:50%;object-fit:cover}
  .photo__actions{display:flex;align-items:center;gap:1rem;flex-wrap:wrap}
  .photo__actions input{position:absolute;width:1px;height:1px;opacity:0}
  .photo__actions label{cursor:pointer;position:relative}
  .photo__actions label:focus-within{outline:2px solid var(--ink);outline-offset:2px}
  .photo__actions label.disabled{opacity:.5;cursor:not-allowed}
  .link-btn{font-size:.9rem;color:var(--muted);text-decoration:underline;text-underline-offset:3px}
  .link-btn:hover{color:var(--ink)}

  textarea{width:100%;padding:.7rem .9rem;border-radius:12px;font:inherit;font-size:1rem;color:var(--ink);resize:vertical;
    background:var(--bg-2);border:1px solid var(--line-strong)}
  textarea:focus{outline:none;border-color:color-mix(in oklab,var(--ink) 45%,transparent);box-shadow:0 0 0 3px color-mix(in oklab,var(--ink) 8%,transparent)}
  .count{text-align:right}
  @media(max-width:520px){.setting .form__row{grid-template-columns:1fr}}

  .footer-actions{margin-top:2rem;display:grid;gap:.75rem;padding-top:1.5rem;border-top:1px solid var(--line)}
</style>
