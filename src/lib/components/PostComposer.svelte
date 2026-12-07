<script>
  import { onDestroy } from 'svelte';
  import { enhance } from '$app/forms';
  import { compressImage } from '#lib/images.js';
  import { CAPTION_MAX } from '#lib/posts.js';

  let { data, form } = $props();

  const MAX_MB = 10;
  const today = $derived(data.today);

  let photos = $state([]);
  let caption = $state('');
  let error = $state('');
  let sending = $state(false);
  let done = $state(false);

  const errors = $derived(form?.errors ?? {});
  const already = $derived(data.already || form?.already);

  function pick(ev) {
    error = '';
    const f = ev.currentTarget.files[0];
    ev.currentTarget.value = '';
    if (!f) return;
    if (f.type && !f.type.startsWith('image/')) { error = 'Seules les images sont acceptées.'; return; }
    if (f.size > MAX_MB * 1024 * 1024) { error = `La photo doit faire moins de ${MAX_MB} Mo.`; return; }
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    photos = [{ url: URL.createObjectURL(f), ready: compressImage(f, { maxSize: 1600, quality: 0.85 }) }];
  }
  function remove(i) {
    URL.revokeObjectURL(photos[i].url);
    photos.splice(i, 1);
    error = '';
  }
  onDestroy(() => photos.forEach((p) => URL.revokeObjectURL(p.url)));


  const submit = async ({ formData, cancel }) => {
    error = '';
    if (photos.length === 0) { error = 'Ajoute au moins une photo.'; return cancel(); }
    sending = true;
    const files = await Promise.all(photos.map((p) => p.ready));
    const total = files.reduce((n, f) => n + f.size, 0);
    if (total > 40 * 1024 * 1024) { sending = false; error = 'Les photos sont trop lourdes ensemble. Retires-en une.'; return cancel(); }
    formData.delete('photos');
    for (const f of files) formData.append('photos', f, f.name);

    return async ({ result, update }) => {
      if (result.type === 'redirect') {
        done = true;
        await new Promise((r) => setTimeout(r, 1700));
        return update();
      }
      sending = false;
      if (result.type === 'error') error = 'L’envoi a échoué. Vérifie ta connexion et réessaie.';
      await update({ reset: false });
    };
  };
</script>

<svelte:head><title>Envoyer ma photo du jour — MELA-31</title></svelte:head>

<div class="app-page">
  <a href="/fil" class="back">← Aujourd’hui</a>
  <p class="eyebrow">{today.december ? `Jour ${today.day} sur 31` : 'Photo du jour'}</p>
  <h1 class="app-title">Ta photo du jour</h1>

  {#if already}
    <div class="done panel">
      <p>Ta photo du jour est déjà envoyée. Rendez-vous demain pour la case suivante. Tes autres photos et vidéos, envoie-les sur le <strong>groupe WhatsApp</strong>.</p>
      <a href="/fil" class="btn-primary btn-block">Voir les photos du jour</a>
    </div>
  {:else if data.closed}
    <div class="done panel">
      <p>Les photos s’envoient en décembre. Rendez-vous le 1<sup>er</sup> décembre pour la première case.</p>
      <a href="/fil" class="btn-primary btn-block">Retour</a>
    </div>
  {:else}
    <p class="app-sub">Tu as bu aujourd’hui ? Envoie la photo : ta case du jour sera cochée et elle apparaîtra dans les publications du jour. Une photo et, si tu veux, une petite légende.</p>

    <form class="publish" method="POST" enctype="multipart/form-data" use:enhance={submit}>
      {#if photos.length === 0}
        <label class="drop" class:disabled={!data.photosEnabled}>
          <input type="file" accept="image/*" onchange={pick} disabled={!data.photosEnabled || sending} />
          <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3.5"/></svg>
          <strong>Prendre ou choisir une photo</strong>
          <span>JPG, PNG ou WebP · {MAX_MB} Mo max</span>
        </label>
      {:else}
        <figure class="shot">
          <img src={photos[0].url} alt="Ta photo" />
          {#if !sending}
            <button type="button" class="shot__x" aria-label="Retirer la photo" onclick={() => remove(0)}>×</button>
          {/if}
        </figure>
      {/if}
      {#if error || errors.photos}<p class="field__error" role="alert">{error || errors.photos}</p>{/if}
      {#if !data.photosEnabled}<p class="field__hint">L'envoi de photos sera activé très bientôt.</p>{/if}

      <div class="field">
        <label for="caption">Légende <span class="muted">(facultatif)</span></label>
        <textarea id="caption" name="caption" rows="3" maxlength={CAPTION_MAX} placeholder="Où, avec qui, l'ambiance…" bind:value={caption}
          aria-invalid={!!errors.caption} aria-describedby="caption-msg"></textarea>
        <p id="caption-msg" class={errors.caption ? 'field__error' : 'field__hint count'}>{errors.caption || `${caption.length}/${CAPTION_MAX}`}</p>
      </div>

      <button class="btn-primary btn-block" disabled={!data.photosEnabled || sending || photos.length === 0}>
        {#if sending}<span class="spin" aria-hidden="true"></span> Envoi en cours…{:else}Valider ma journée{/if}
      </button>
      <p class="limit">Une seule publication par jour. Tes autres photos et vidéos, envoie-les sur le <strong>groupe WhatsApp</strong>.</p>
    </form>
  {/if}
</div>

{#if done}
  <div class="ok" role="alertdialog" aria-live="assertive" aria-label="Boisson du jour validée">
    <div class="ok__box">
      <svg class="ok__check" viewBox="0 0 52 52" aria-hidden="true">
        <circle cx="26" cy="26" r="24" />
        <path d="M15 27l7 7 15-16" />
      </svg>
      <strong>Boisson du jour validée !</strong>
      <span>Ta case du jour est cochée.</span>
    </div>
  </div>
{/if}

<style>
  .publish{margin-top:1.75rem;display:grid;gap:1.25rem}
  input[type=file]{position:absolute;width:1px;height:1px;opacity:0}

  .back{display:inline-block;margin-bottom:1rem;color:var(--muted);font-size:.9rem}
  .back:hover{color:var(--ink)}
  .limit{padding:.8rem 1rem;border-radius:12px;background:var(--bg-2);border:1px solid var(--line);color:var(--muted);font-size:.88rem;line-height:1.55;text-align:center}
  .limit strong{color:var(--ink)}
  .done{margin-top:1.5rem;display:grid;gap:1rem}
  .done p{color:var(--muted);line-height:1.6}

  .drop{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.5rem;min-height:240px;padding:2rem;cursor:pointer;
    border:1.5px dashed var(--line-strong);border-radius:1.25rem;color:var(--muted);text-align:center;transition:border-color .15s,background .15s}
  .drop:hover,.drop:focus-within{border-color:color-mix(in oklab,var(--ink) 40%,transparent);background:color-mix(in oklab,var(--ink) 2%,transparent)}
  .drop.disabled{opacity:.5;cursor:not-allowed}
  .drop strong{color:var(--ink);font-weight:600;font-size:1.05rem}
  .drop span{font-size:.85rem}

  /* Aperçu : taille fixe quelle que soit la photo (portrait, paysage, très grande). */
  .shot{position:relative;display:inline-block;justify-self:start;max-width:100%;height:220px;margin:0;border-radius:.9rem;overflow:hidden;background:var(--bg-2)}
  .shot img{width:auto;max-width:100%;height:100%;object-fit:contain;display:block}
  .shot__x{position:absolute;top:.5rem;right:.5rem;width:32px;height:32px;border-radius:50%;background:rgba(0,5,16,.75);color:#fff;font-size:1.2rem;line-height:1}

  textarea{width:100%;padding:.75rem .9rem;border-radius:12px;font:inherit;font-size:1rem;color:var(--ink);
    background:var(--bg-2);border:1px solid var(--line-strong)}
  textarea{resize:vertical}
  textarea:focus{outline:none;border-color:color-mix(in oklab,var(--ink) 45%,transparent);box-shadow:0 0 0 3px color-mix(in oklab,var(--ink) 8%,transparent)}
  .count{text-align:right}


  .ok{position:fixed;inset:0;z-index:100;display:grid;place-items:center;padding:1.5rem;background:rgba(0,5,16,.55);animation:fade .2s ease-out}
  .ok__box{display:grid;justify-items:center;gap:.4rem;width:min(20rem,100%);padding:1.75rem 1.5rem;border-radius:1.25rem;background:var(--bg-2);text-align:center;
    animation:pop .35s var(--ease)}
  .ok__box strong{margin-top:.5rem;font-size:1.15rem;font-weight:700;color:#16a34a}
  .ok__box span{color:var(--muted);font-size:.92rem}
  .ok__check{width:72px;height:72px}
  .ok__check circle{fill:#16a34a;transform-origin:center;animation:pop .4s var(--ease)}
  .ok__check path{fill:none;stroke:#fff;stroke-width:4.5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:40;stroke-dashoffset:40;animation:draw .45s .25s ease-out forwards}
  @keyframes pop{from{transform:scale(.6);opacity:0}}
  @keyframes fade{from{opacity:0}}
  @keyframes draw{to{stroke-dashoffset:0}}
  @media (prefers-reduced-motion:reduce){.ok,.ok__box,.ok__check circle{animation:none}.ok__check path{animation:none;stroke-dashoffset:0}}

  .spin{display:inline-block;width:1em;height:1em;margin-right:.5rem;vertical-align:-.15em;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;animation:r .7s linear infinite}
  @keyframes r{to{transform:rotate(360deg)}}
</style>
