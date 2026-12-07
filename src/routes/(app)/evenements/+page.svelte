<script>
  import { fit } from '#lib/images.js';
  import { eventDate } from '#lib/events.js';
  import { isAdmin } from '#lib/roles.js';

  let { data } = $props();
</script>

<svelte:head><title>Événements — MELA-31</title></svelte:head>

<div class="app-page">
  <p class="eyebrow">MELA 31</p>
  <div class="head">
    <h1 class="app-title">Événements</h1>
    {#if isAdmin(data.user)}<a href="/admin/activites?nouveau=evenement" class="btn-secondary">Créer</a>{/if}
  </div>
  <p class="app-sub">Les rendez-vous de la communauté. Dis si tu viens, ça aide à s’organiser.</p>

  {#snippet card(e)}
    <a class="ev" class:off={e.cancelledAt} href="/evenements/{e.id}">
      {#if e.posterUrl}<img src={fit(e.posterUrl, 240)} alt="" loading="lazy" />{/if}
      <span class="ev__txt">
        <span class="ev__date">{eventDate(e.startsAt)}</span>
        <strong>{e.title}</strong>
        <span class="muted">{e.place}</span>
        <span class="ev__foot">
          {#if e.cancelledAt}<span class="cancel">Annulé</span>
          {:else if e.me}<span class="me">Tu viens</span>{/if}
          <span class="muted">{e.going === 0 ? 'Personne n’a encore répondu' : `${e.going} ${e.going > 1 ? 'viennent' : 'vient'}`}</span>
        </span>
      </span>
    </a>
  {/snippet}

  <section class="section">
    <h2 class="section__title">À venir</h2>
    {#if data.upcoming.length === 0}
      <p class="empty">Aucun événement prévu pour l’instant.</p>
    {:else}
      <div class="list">{#each data.upcoming as e (e.id)}{@render card(e)}{/each}</div>
    {/if}
  </section>

  {#if data.past.length}
    <section class="section">
      <h2 class="section__title">Passés</h2>
      <div class="list past">{#each data.past as e (e.id)}{@render card(e)}{/each}</div>
    </section>
  {/if}
</div>

<style>
  .head{display:flex;align-items:center;justify-content:space-between;gap:1rem}
  .list{display:grid;gap:.75rem}
  .ev{display:flex;gap:1rem;padding:1rem;border:1px solid var(--line);border-radius:1rem;background:var(--bg-2);transition:border-color .15s}
  .ev:hover{border-color:var(--line-strong)}
  .ev img{width:84px;height:84px;flex-shrink:0;object-fit:cover;border-radius:.7rem}
  .ev__txt{display:grid;gap:.15rem;min-width:0}
  .ev__date{font-size:.8rem;color:var(--muted)}
  .ev__date::first-letter{text-transform:uppercase}
  .ev strong{font-size:1.05rem;font-weight:600}
  .ev__foot{display:flex;gap:.6rem;align-items:center;margin-top:.3rem;font-size:.85rem}
  .me{font-weight:600;color:var(--accent)}
  .cancel{font-weight:600;color:var(--error-strong)}
  .off strong{text-decoration:line-through}
  .past .ev{opacity:.75}
</style>
