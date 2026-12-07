<script>
  import { enhance } from '$app/forms';

  let { data, form } = $props();
  let busy = $state(false);

  const HELP = {
    inscriptions: 'Fermées : la page « Créer un compte » affiche un message, et toute tentative est refusée par le serveur.',
    decembre: 'En décembre seulement : hors décembre, personne ne peut envoyer de photo du jour.',
    debut: 'À 6 h, une photo envoyée à 2 h du matin compte pour la veille (pratique pour les soirées).',
  };

  const send = () => {
    busy = true;
    return async ({ update }) => { await update({ reset: false }); busy = false; };
  };
</script>

<svelte:head><title>Réglages — Administration MELA-31</title></svelte:head>

<h1 class="adm-h">Réglages</h1>
<p class="muted lead">Visible seulement par toi. Chaque changement est noté dans le journal.</p>

{#if form?.ok}<p class="notice notice--ok" role="status">{form.ok}</p>{/if}
{#if form?.message}<p class="notice notice--error" role="alert">{form.message}</p>{/if}

<div class="list">
  {#each data.settings as s (s.key)}
    <form method="POST" class="panel set" use:enhance={send}>
      <input type="hidden" name="cle" value={s.key} />
      <div>
        <label class="adm-label" for="r-{s.key}">{s.label}</label>
        <p class="muted small">{HELP[s.key]}</p>
      </div>
      <div class="ctl">
        <select id="r-{s.key}" class="adm-select" name="valeur" value={s.value}>
          {#each Object.entries(s.values) as [v, label]}<option value={v}>{label}</option>{/each}
        </select>
        <button class="adm-btn" disabled={busy}>Enregistrer</button>
      </div>
    </form>
  {/each}
</div>

<h2 class="sub">Exporter</h2>
<div class="panel exports">
  <p class="muted small">Fichiers CSV (séparateur « ; »), qui s’ouvrent dans Excel. Ils contiennent des e-mails et des numéros de téléphone, donc ne les partage pas.</p>
  <div class="row">
    <a class="adm-btn" href="/admin/export/membres" download>Liste des membres</a>
    <a class="adm-btn" href="/admin/export/participation" download>Participation de décembre</a>
  </div>
</div>

<style>
  .lead{margin:.35rem 0 1.25rem;font-size:.92rem}
  .list{display:grid;gap:.75rem}
  .set{display:grid;gap:.85rem}
  @media (min-width:760px){.set{grid-template-columns:1fr auto;align-items:center}}
  .set p{margin-top:.2rem;line-height:1.45}
  .ctl{display:flex;gap:.5rem}
  .ctl .adm-select{min-width:15rem}
  .sub{font-size:1rem;font-weight:600;margin:2rem 0 .75rem}
  .exports{display:grid;gap:.85rem}
  .row{display:flex;flex-wrap:wrap;gap:.5rem}
</style>
