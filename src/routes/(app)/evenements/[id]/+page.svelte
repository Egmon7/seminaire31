<script>
  import { enhance } from '$app/forms';
  import Avatar from '#lib/components/Avatar.svelte';
  import { fit } from '#lib/images.js';
  import { eventDateLong, eventTime } from '#lib/events.js';
  import { isAdmin } from '#lib/roles.js';

  let { data, form } = $props();
  const e = $derived(data.event);
  let busy = $state(false);

  const send = () => {
    busy = true;
    return async ({ update }) => { await update(); busy = false; };
  };
</script>

<svelte:head><title>{e.title} — MELA-31</title></svelte:head>

<div class="app-page">
  <a href="/evenements" class="back">← Événements</a>

  {#if e.posterUrl}
    <img class="poster" src={fit(e.posterUrl, 1000)} alt="Affiche : {e.title}" width={e.posterWidth} height={e.posterHeight} />
  {/if}

  <p class="eyebrow">{eventDateLong(e.startsAt)} · {eventTime(e.startsAt)}</p>
  <h1 class="app-title" class:off={e.cancelledAt}>{e.title}</h1>
  <p class="place">{e.place}</p>

  {#if e.cancelledAt}
    <p class="notice notice--error">Cet événement est annulé.</p>
  {:else if e.past}
    <p class="notice">Cet événement est passé.</p>
  {:else}
    <form method="POST" class="rsvp" use:enhance={send}>
      <input type="hidden" name="vient" value={e.me ? 'non' : 'oui'} />
      {#if e.me}
        <p><strong>Tu viens.</strong> On compte sur toi.</p>
        <button class="btn-secondary" disabled={busy}>Je ne viens plus</button>
      {:else}
        <button class="btn-primary" disabled={busy}>Je viens</button>
      {/if}
    </form>
  {/if}
  {#if form?.message}<p class="notice notice--error" role="alert">{form.message}</p>{/if}

  {#if e.description}<p class="desc">{e.description}</p>{/if}

  <section class="section">
    <h2 class="section__title">{data.attendees.length === 0 ? 'Personne n’a encore dit « je viens »' : `${data.attendees.length} ${data.attendees.length > 1 ? 'personnes viennent' : 'personne vient'}`}</h2>
    {#if data.attendees.length}
      <ul class="people">
        {#each data.attendees as a (a.id)}
          <li><a href="/membres/{a.id}"><Avatar user={a} px={36} /><span>{a.prenom} {a.nom}</span></a></li>
        {/each}
      </ul>
    {/if}
  </section>

  {#if isAdmin(data.user)}<a class="admin-link muted small" href="/admin/activites/evenement/{e.id}">Modifier dans l’administration</a>{/if}
</div>

<style>
  .back{display:inline-block;margin-bottom:1rem;color:var(--muted);font-size:.9rem}
  .poster{width:100%;max-height:60svh;object-fit:cover;border-radius:1.1rem;margin-bottom:1.25rem;background:var(--bg-2)}
  .off{text-decoration:line-through}
  .place{margin-top:.4rem;color:var(--muted);font-size:1.05rem}
  .rsvp{display:flex;flex-wrap:wrap;align-items:center;gap:1rem;margin-top:1.25rem}
  .desc{margin-top:1.5rem;line-height:1.65;white-space:pre-line;overflow-wrap:anywhere}
  .people{display:grid;grid-template-columns:repeat(auto-fill,minmax(12rem,1fr));gap:.6rem;margin-top:1rem}
  .people a{display:flex;align-items:center;gap:.6rem;font-size:.93rem}
  .people a:hover span{text-decoration:underline}
  .admin-link{display:inline-block;margin-top:2rem;text-decoration:underline}
</style>
