<script>
  import { enhance } from '$app/forms';
  import { fit } from '#lib/images.js';

  import { untrack } from 'svelte';

  let { values = {}, errors = {}, posterUrl = null, minStart = undefined, submit = 'Enregistrer', action = '?/enregistrer', oncancel = null } = $props();
  const init = untrack(() => values ?? {});
  let title = $state(init.title ?? '');
  let start = $state(init.start ?? '');
  let place = $state(init.place ?? '');
  let description = $state(init.description ?? '');
  let busy = $state(false);
  let preview = $state(null);
  let removePoster = $state(false);

  function pick(e) {
    const f = e.currentTarget.files?.[0];
    if (preview) URL.revokeObjectURL(preview);
    preview = f ? URL.createObjectURL(f) : null;
    if (f) removePoster = false;
  }

  const send = () => {
    busy = true;
    return async ({ update }) => { await update({ reset: false }); busy = false; };
  };
</script>

<form method="POST" {action} enctype="multipart/form-data" class="ef panel" use:enhance={send} novalidate>
  <div>
    <label class="adm-label" for="titre">Titre</label>
    <input id="titre" class="adm-input" name="titre" maxlength="80" bind:value={title} required aria-invalid={!!errors.titre} />
    {#if errors.titre}<p class="field__error">{errors.titre}</p>{/if}
  </div>
  <div class="row">
    <div>
      <label class="adm-label" for="debut">Date et heure (Kinshasa)</label>
      <input id="debut" class="adm-input" type="datetime-local" name="debut" bind:value={start} min={minStart} required aria-invalid={!!errors.debut} />
      {#if errors.debut}<p class="field__error">{errors.debut}</p>{/if}
    </div>
    <div>
      <label class="adm-label" for="lieu">Lieu</label>
      <input id="lieu" class="adm-input" name="lieu" maxlength="120" bind:value={place} placeholder="Ex. : Salle paroissiale, Lingwala" required aria-invalid={!!errors.lieu} />
      {#if errors.lieu}<p class="field__error">{errors.lieu}</p>{/if}
    </div>
  </div>
  <div>
    <label class="adm-label" for="description">Description <span class="muted">(facultatif)</span></label>
    <textarea id="description" class="adm-textarea" name="description" maxlength="1500" rows="5" aria-invalid={!!errors.description} bind:value={description}></textarea>
    {#if errors.description}<p class="field__error">{errors.description}</p>{/if}
  </div>
  <div>
    <span class="adm-label">Affiche <span class="muted">(facultatif)</span></span>
    <div class="poster">
      {#if preview}
        <img src={preview} alt="" />
      {:else if posterUrl && !removePoster}
        <img src={fit(posterUrl, 400)} alt="" />
      {/if}
      <div class="poster__acts">
        <label class="adm-btn">
          {posterUrl || preview ? 'Changer l’image' : 'Choisir une image'}
          <input type="file" name="affiche" accept="image/*" onchange={pick} />
        </label>
        {#if posterUrl && !preview}
          <label class="check"><input type="checkbox" name="retirer_affiche" bind:checked={removePoster} /> Retirer l’affiche</label>
        {/if}
      </div>
    </div>
    {#if errors.affiche}<p class="field__error">{errors.affiche}</p>{/if}
  </div>
  <div class="ef__acts">
    <button class="btn-primary" disabled={busy}>{busy ? 'Enregistrement…' : submit}</button>
    {#if oncancel}<button type="button" class="btn-secondary" onclick={oncancel}>Annuler</button>{/if}
  </div>
</form>

<style>
  .ef{display:grid;gap:1rem}
  .row{display:grid;gap:1rem}
  @media (min-width:700px){.row{grid-template-columns:1fr 1fr}}
  .poster{display:flex;flex-wrap:wrap;gap:1rem;align-items:center}
  .poster img{width:140px;max-height:200px;object-fit:cover;border-radius:.75rem;border:1px solid var(--line)}
  .poster__acts{display:grid;gap:.6rem}
  .poster input[type=file]{position:absolute;width:1px;height:1px;opacity:0}
  .poster label.adm-btn{position:relative;cursor:pointer}
  .check{display:flex;gap:.45rem;align-items:center;font-size:.88rem;color:var(--muted);cursor:pointer}
  .ef__acts{display:flex;gap:.5rem;flex-wrap:wrap}
</style>
