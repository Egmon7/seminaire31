<script>
  import Avatar from '#lib/components/Avatar.svelte';
  import { ROLES } from '#lib/roles.js';

  let { data } = $props();

  const FILTRES = { tous: 'Tous', confirmes: 'Actifs', non_confirmes: 'Non confirmés', suspendus: 'Suspendus', equipe: 'Équipe' };
  const date = (d) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Kinshasa' }).format(new Date(d));
  const link = (o) => {
    const p = new URLSearchParams();
    const v = { q: data.q, filtre: data.filtre, page: 1, ...o };
    if (v.q) p.set('q', v.q);
    if (v.filtre !== 'tous') p.set('filtre', v.filtre);
    if (v.page > 1) p.set('page', v.page);
    const s = p.toString();
    return s ? `?${s}` : '?';
  };
</script>

<svelte:head><title>Membres — Administration MELA-31</title></svelte:head>

<div class="adm-bar">
  <h1 class="adm-h">Membres <span class="muted">({data.total})</span></h1>
  <form method="GET" class="search" data-sveltekit-keepfocus data-sveltekit-replacestate>
    {#if data.filtre !== 'tous'}<input type="hidden" name="filtre" value={data.filtre} />{/if}
    <input class="adm-input" type="search" name="q" value={data.q} placeholder="Nom, e-mail, téléphone…" maxlength="80" aria-label="Rechercher un membre" />
    <button class="adm-btn">Chercher</button>
  </form>
</div>

<div class="filters">
  {#each Object.entries(FILTRES) as [k, label]}
    <a href={link({ filtre: k })} class="adm-tag" class:on={data.filtre === k}>{label}</a>
  {/each}
</div>

{#if data.members.length === 0}
  <p class="adm-empty">Aucun membre ne correspond.</p>
{:else}
  <div class="adm-scroll">
    <table class="adm-table">
      <thead><tr><th>Membre</th><th>Téléphone</th><th>Statut</th><th>Photos</th><th>Inscrit le</th></tr></thead>
      <tbody>
        {#each data.members as m (m.id)}
          <tr>
            <td>
              <a class="adm-who" href="/admin/membres/{m.id}">
                <Avatar user={m} px={34} />
                <span><strong>{m.prenom} {m.nom}</strong><small>{m.email}</small></span>
              </a>
            </td>
            <td class="nowrap">{m.telephone}</td>
            <td><div class="tags">
              {#if m.role !== 'membre'}<span class="adm-tag adm-tag--ok">{ROLES[m.role].nom}</span>{/if}
              {#if m.suspendedAt}<span class="adm-tag adm-tag--bad">Suspendu</span>
              {:else if !m.emailVerified}<span class="adm-tag adm-tag--warn">Non confirmé</span>
              {:else if m.role === 'membre'}<span class="adm-tag">Actif</span>{/if}
            </div></td>
            <td>{m.posts}</td>
            <td class="nowrap muted">{date(m.createdAt)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  {#if data.pages > 1}
    <nav class="pager" aria-label="Pages">
      {#if data.page > 1}<a class="adm-btn" href={link({ page: data.page - 1 })}>← Précédent</a>{/if}
      <span class="muted">Page {data.page} sur {data.pages}</span>
      {#if data.page < data.pages}<a class="adm-btn" href={link({ page: data.page + 1 })}>Suivant →</a>{/if}
    </nav>
  {/if}
{/if}

<style>
  .search{display:flex;gap:.5rem;flex:1;max-width:26rem}
  .filters{display:flex;flex-wrap:wrap;gap:.4rem;margin-bottom:1rem}
  .filters a{padding:.3rem .75rem;font-size:.85rem}
  .filters a.on{color:var(--ink);border-color:var(--ink)}
  .adm-who:hover strong{text-decoration:underline}
  .tags{display:flex;flex-wrap:wrap;gap:.3rem}
  .nowrap{white-space:nowrap}
  .pager{display:flex;align-items:center;justify-content:center;gap:1rem;margin-top:1.25rem;font-size:.9rem}
</style>
