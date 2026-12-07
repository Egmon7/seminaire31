<script>
  import { enhance } from '$app/forms';
  import EventForm from '#lib/components/EventForm.svelte';
  import Avatar from '#lib/components/Avatar.svelte';
  import { eventDate } from '#lib/events.js';
  import { confirmFirst } from '#lib/confirm.svelte.js';

  let { data, form } = $props();
  const e = $derived(data.event);
  let busy = $state(false);

  const after = () => {
    busy = true;
    return async ({ update }) => { await update({ reset: false }); busy = false; };
  };
  const send = (title, opts) => confirmFirst(title, { ...opts, onsend: after });
</script>

<svelte:head><title>{e.title} — Administration MELA-31</title></svelte:head>

<a href="/admin/activites" class="back">← Activités</a>
<div class="adm-bar">
  <h1 class="adm-h">{e.title} {#if e.cancelledAt}<span class="adm-tag adm-tag--bad">Annulé</span>{/if}</h1>
  <a class="adm-btn" href="/evenements/{e.id}">Voir côté membres</a>
</div>
<p class="muted when">{eventDate(e.startsAt)} · {e.place}</p>

{#if data.created && !form}<p class="notice notice--ok" role="status">Événement créé. Les membres le voient dans « Événements ».</p>{/if}
{#if form?.ok}<p class="notice notice--ok" role="status">{form.ok}</p>{/if}
{#if form?.message}<p class="notice notice--error" role="alert">{form.message}</p>{/if}

<div class="cols">
  <div>
    <EventForm values={form?.values ?? data.values} errors={form?.errors} posterUrl={e.posterUrl} />
  </div>

  <aside class="side">
    <section class="panel">
      <h2>Je viens <span class="muted">({data.attendees.length})</span></h2>
      {#if data.attendees.length === 0}
        <p class="muted small">Personne pour l’instant.</p>
      {:else}
        <ul class="people">
          {#each data.attendees as a (a.id)}
            <li><a class="adm-who" href="/admin/membres/{a.id}"><Avatar user={a} px={28} /><span>{a.prenom} {a.nom}</span></a></li>
          {/each}
        </ul>
      {/if}
    </section>

    <section class="panel stack">
      {#if e.cancelledAt}
        <form method="POST" action="?/retablir" use:enhance={send('Rétablir l’événement ?', { detail: 'Il redevient normal pour les membres, qui peuvent de nouveau dire « je viens ».', label: 'Rétablir' })}><button class="adm-btn" disabled={busy}>Rétablir l’événement</button></form>
      {:else}
        <form method="POST" action="?/annuler" use:enhance={send('Annuler l’événement ?', { detail: 'Il reste visible pour les membres, marqué « annulé ». Tu pourras le rétablir.', label: 'Annuler l’événement', danger: true })}>
          <button class="adm-btn adm-btn--danger" disabled={busy}>Annuler l’événement</button>
        </form>
      {/if}
      <details>
        <summary>Supprimer l’événement</summary>
        <form method="POST" action="?/supprimer" class="stack" use:enhance={send('Supprimer l’événement ?', { detail: 'L’événement, son affiche et la liste des participants sont effacés définitivement.', label: 'Supprimer', danger: true })}>
          <input class="adm-input" name="confirmation" autocomplete="off" placeholder="Écris SUPPRIMER" required />
          <button class="adm-btn adm-btn--danger" disabled={busy}>Supprimer</button>
        </form>
      </details>
    </section>
  </aside>
</div>

<style>
  .back{display:inline-block;margin-bottom:1rem;color:var(--muted);font-size:.9rem}
  .when{margin:-.75rem 0 1rem;font-size:.92rem}
  .cols{display:grid;gap:1rem;margin-top:1rem}
  @media (min-width:900px){.cols{grid-template-columns:minmax(0,1fr) 18rem;align-items:start}}
  .side{display:grid;gap:1rem}
  h2{font-size:1rem;font-weight:600;margin-bottom:.75rem}
  .people{display:grid;gap:.5rem;max-height:22rem;overflow-y:auto;font-size:.9rem}
  .stack{display:grid;gap:.75rem}
  .stack .adm-btn{width:100%}
  summary{cursor:pointer;color:var(--error-strong);font-size:.88rem}
  details .stack{margin-top:.6rem}
</style>
