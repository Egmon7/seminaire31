<script>
  import { untrack } from 'svelte';
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import EventForm from '#lib/components/EventForm.svelte';
  import { confirmFirst } from '#lib/confirm.svelte.js';
  import { eventDate } from '#lib/events.js';
  import { fit } from '#lib/images.js';

  let { data, form } = $props();

  const KINDS = ['annonce', 'evenement'];
  const FILTERS = { tout: 'Tout', annonces: 'Annonces', evenements: 'Événements' };

  // Formulaire ouvert : celui demandé dans l'adresse, ou celui qui vient d'échouer.
  const initial = untrack(() => form?.kind ?? page.url.searchParams.get('nouveau'));
  let creating = $state(KINDS.includes(initial) ? initial : null);
  const v0 = untrack(() => (form?.kind === 'annonce' ? form.values : {}) ?? {});
  let title = $state(v0.title ?? '');
  let body = $state(v0.body ?? '');
  let end = $state(v0.end || untrack(() => data.defaultEnd));
  let busy = $state(false);
  const f0 = untrack(() => page.url.searchParams.get('voir'));
  let filter = $state(f0 in FILTERS ? f0 : 'tout');

  const annErrors = $derived(form?.kind === 'annonce' ? form.errors ?? {} : {});
  const evForm = $derived(form?.kind === 'evenement' ? form : null);

  function open(kind) {
    creating = creating === kind ? null : kind;
  }

  const sendAnnonce = () => {
    busy = true;
    return async ({ result, update }) => {
      await update({ reset: false });
      busy = false;
      if (result.type === 'success') { title = ''; body = ''; end = data.defaultEnd; creating = null; }
    };
  };
  const after = () => {
    busy = true;
    return async ({ update }) => { await update(); busy = false; };
  };
  const ask = (t, opts) => confirmFirst(t, { ...opts, onsend: after });

  const nowMs = Date.now();
  const live = (a) => new Date(a.startsAt) <= nowMs && new Date(a.endsAt) > nowMs;
  const when = (d) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Kinshasa' })
    .format(new Date(d)).replace(':', ' h ');

  const items = $derived.by(() => {
    const ann = filter === 'evenements' ? [] : data.announcements.map((a) => ({ kind: 'annonce', key: 'a' + a.id, at: a.startsAt, current: live(a) || new Date(a.startsAt) > nowMs, a }));
    const ev = filter === 'annonces' ? [] : [
      ...data.upcoming.map((e) => ({ kind: 'evenement', key: 'e' + e.id, at: e.startsAt, current: true, e })),
      ...data.past.map((e) => ({ kind: 'evenement', key: 'e' + e.id, at: e.startsAt, current: false, e })),
    ];
    const all = [...ann, ...ev];
    return {
      current: all.filter((x) => x.current).sort((x, y) => new Date(x.at) - new Date(y.at)),
      done: all.filter((x) => !x.current).sort((x, y) => new Date(y.at) - new Date(x.at)),
    };
  });
</script>

<svelte:head><title>Activités — Administration MELA-31</title></svelte:head>

<div class="adm-bar">
  <h1 class="adm-h">Activités</h1>
  <div class="create">
    <button type="button" class="adm-btn" class:on={creating === 'annonce'} aria-expanded={creating === 'annonce'} onclick={() => open('annonce')}>+ Nouvelle annonce</button>
    <button type="button" class="adm-btn" class:on={creating === 'evenement'} aria-expanded={creating === 'evenement'} onclick={() => open('evenement')}>+ Nouvel événement</button>
  </div>
</div>
<p class="muted lead">Les annonces s’affichent en haut de « Aujourd’hui » jusqu’à leur date de fin. Les événements ont leur page, où les membres disent s’ils viennent.</p>

{#if form?.ok}<p class="notice notice--ok" role="status">{form.ok}</p>{/if}
{#if form?.message}<p class="notice notice--error" role="alert">{form.message}</p>{/if}

{#if creating === 'annonce'}
  <section class="creating">
    <h2 class="sub">Nouvelle annonce</h2>
    <form method="POST" action="?/annonce" class="panel ann" use:enhance={sendAnnonce} novalidate>
      <div>
        <label class="adm-label" for="titre">Titre</label>
        <input id="titre" class="adm-input" name="titre" maxlength="80" bind:value={title} required aria-invalid={!!annErrors.titre} />
        {#if annErrors.titre}<p class="field__error">{annErrors.titre}</p>{/if}
      </div>
      <div>
        <label class="adm-label" for="texte">Message</label>
        <textarea id="texte" class="adm-textarea" name="texte" maxlength="600" rows="4" required bind:value={body} aria-invalid={!!annErrors.texte}></textarea>
        <p class={annErrors.texte ? 'field__error' : 'field__hint count'}>{annErrors.texte || `${body.length}/600`}</p>
      </div>
      <div>
        <label class="adm-label" for="fin">Visible jusqu’au (heure de Kinshasa)</label>
        <input id="fin" class="adm-input short" type="datetime-local" name="fin" bind:value={end} min={data.now} required aria-invalid={!!annErrors.fin} />
        {#if annErrors.fin}<p class="field__error">{annErrors.fin}</p>{/if}
      </div>
      <div class="acts">
        <button class="btn-primary" disabled={busy}>{busy ? 'Publication…' : 'Publier l’annonce'}</button>
        <button type="button" class="btn-secondary" onclick={() => (creating = null)}>Annuler</button>
      </div>
    </form>
  </section>
{:else if creating === 'evenement'}
  <section class="creating">
    <h2 class="sub">Nouvel événement</h2>
    <EventForm action="?/evenement" values={evForm?.values} errors={evForm?.errors} minStart={data.now}
      submit="Créer l’événement" oncancel={() => (creating = null)} />
  </section>
{/if}

<div class="filters" role="group" aria-label="Afficher">
  {#each Object.entries(FILTERS) as [k, label]}
    <button type="button" class="adm-tag" class:on={filter === k} aria-pressed={filter === k} onclick={() => (filter = k)}>{label}</button>
  {/each}
</div>

{#snippet row(x)}
  {#if x.kind === 'annonce'}
    <li class="item panel">
      <div class="item__main">
        <p class="item__meta">
          <span class="adm-tag">Annonce</span>
          {#if live(x.a)}<span class="adm-tag adm-tag--ok">En ligne</span>{:else if new Date(x.a.startsAt) > nowMs}<span class="adm-tag">Programmée</span>{:else}<span class="adm-tag">Terminée</span>{/if}
          <span class="muted">du {when(x.a.startsAt)} au {when(x.a.endsAt)}</span>
        </p>
        <strong>{x.a.title}</strong>
        <p class="item__body">{x.a.body}</p>
        {#if x.a.author}<p class="muted small">Par {x.a.author.prenom} {x.a.author.nom}</p>{/if}
      </div>
      <div class="item__acts">
        {#if live(x.a)}
          <form method="POST" action="?/terminer" use:enhance={ask(`Retirer « ${x.a.title} » ?`, { detail: 'L’annonce disparaît tout de suite de la page Aujourd’hui.', label: 'Retirer' })}>
            <input type="hidden" name="id" value={x.a.id} /><button class="adm-btn" disabled={busy}>Retirer</button>
          </form>
        {/if}
        <form method="POST" action="?/supprimer" use:enhance={ask(`Supprimer « ${x.a.title} » ?`, { detail: 'L’annonce est effacée de la liste.', label: 'Supprimer', danger: true })}>
          <input type="hidden" name="id" value={x.a.id} /><button class="adm-btn adm-btn--danger" disabled={busy}>Supprimer</button>
        </form>
      </div>
    </li>
  {:else}
    <li>
      <a class="item item--link panel" href="/admin/activites/evenement/{x.e.id}">
        {#if x.e.posterUrl}<img src={fit(x.e.posterUrl, 160)} alt="" loading="lazy" />{/if}
        <div class="item__main">
          <p class="item__meta">
            <span class="adm-tag">Événement</span>
            {#if x.e.cancelledAt}<span class="adm-tag adm-tag--bad">Annulé</span>{/if}
            <span class="muted">{eventDate(x.e.startsAt)}</span>
          </p>
          <strong class:off={x.e.cancelledAt}>{x.e.title}</strong>
          <p class="muted small">{x.e.place} · {x.e.going === 0 ? 'personne n’a répondu' : `${x.e.going} « je viens »`}</p>
        </div>
        <span class="item__go" aria-hidden="true">›</span>
      </a>
    </li>
  {/if}
{/snippet}

<h2 class="sub">En cours et à venir</h2>
{#if items.current.length === 0}
  <p class="adm-empty">Rien en cours. Crée une annonce ou un événement avec les boutons en haut.</p>
{:else}
  <ul class="list">{#each items.current as x (x.key)}{@render row(x)}{/each}</ul>
{/if}

{#if items.done.length}
  <h2 class="sub">Terminées et passées</h2>
  <ul class="list done">{#each items.done as x (x.key)}{@render row(x)}{/each}</ul>
{/if}

<style>
  .create{display:flex;gap:.5rem;flex-wrap:wrap}
  .create .adm-btn.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
  .lead{margin:-.5rem 0 1.25rem;font-size:.92rem;max-width:42rem}
  .creating{margin-bottom:1.5rem;max-width:44rem}
  .sub{font-size:1rem;font-weight:600;margin:1.5rem 0 .75rem}
  .creating .sub{margin-top:0}
  .ann{display:grid;gap:1rem}
  .short{max-width:16rem}
  .count{text-align:right}
  .acts{display:flex;gap:.5rem;flex-wrap:wrap}

  .filters{display:flex;gap:.4rem;margin-top:.5rem}
  .filters .adm-tag{padding:.3rem .75rem;font-size:.85rem;cursor:pointer;background:none}
  .filters .adm-tag.on{color:var(--ink);border-color:var(--ink)}

  .list{display:grid;gap:.6rem}
  .item{display:flex;gap:1rem;align-items:flex-start;padding:1rem}
  .item--link{align-items:center;transition:border-color .15s}
  .item--link:hover{border-color:var(--line-strong)}
  .item img{width:64px;height:64px;object-fit:cover;border-radius:.6rem;flex-shrink:0}
  .item__main{flex:1;min-width:0;display:grid;gap:.3rem}
  .item__meta{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;font-size:.82rem}
  .item strong{font-weight:600}
  .item__body{white-space:pre-line;line-height:1.5;font-size:.92rem;overflow-wrap:anywhere}
  .item__acts{display:flex;gap:.4rem;flex-shrink:0}
  .item__go{font-size:1.4rem;color:var(--muted)}
  .off{text-decoration:line-through}
  .done .item{opacity:.72}
  @media (max-width:640px){.item{flex-wrap:wrap}.item__acts{width:100%;justify-content:flex-end}}
</style>
