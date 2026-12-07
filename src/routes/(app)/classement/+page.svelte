<script>
  import DayStrip from '#lib/components/DayStrip.svelte';
  import Avatar from '#lib/components/Avatar.svelte';

  let { data } = $props();
  const today = $derived(data.today);
  const upTo = $derived(today.december ? today.day : 31);
  let tab = $state('mois');
  let atEnd = $state(false);

  const weekStart = $derived(Math.max(1, upTo - 6));
  const members = $derived(data.members);
  const score = (m) => (tab === 'mois' ? m.days.length : m.days.filter((d) => d >= weekStart && d <= upTo).length);
  // À égalité, ordre alphabétique : le classement ne change pas d'une visite à l'autre.
  const ranked = $derived([...members].filter((m) => tab === 'mois' || score(m) > 0)
    .sort((a, b) => score(b) - score(a) || `${a.prenom} ${a.nom}`.localeCompare(`${b.prenom} ${b.nom}`, 'fr')));
  const out = $derived(tab === 'mois' ? upTo : upTo - weekStart + 1);
</script>

<svelte:head><title>Classement — MELA-31</title></svelte:head>

<div class="app-page">
  <p class="eyebrow">Régularité, pas quantité</p>
  <h1 class="app-title">Classement</h1>
  <p class="app-sub">Une case par jour où le membre a envoyé sa photo. Le plus régulier mène.</p>

  <div class="tabs" role="tablist">
    <button role="tab" aria-selected={tab === 'mois'} class:on={tab === 'mois'} onclick={() => (tab = 'mois')}>Tout décembre</button>
    <button role="tab" aria-selected={tab === 'semaine'} class:on={tab === 'semaine'} onclick={() => (tab = 'semaine')}>7 derniers jours</button>
  </div>

  {#if ranked.length === 0}
    <p class="empty">{tab === 'mois' ? 'Personne n’a encore envoyé de photo du jour ce mois-ci.' : 'Personne n’a envoyé de photo ces 7 derniers jours.'} <strong>La première case, c’est peut-être la tienne.</strong></p>
  {/if}
  <ol class="rank" class:more={ranked.length > 5 && !atEnd} tabindex="0"
    onscroll={(e) => { const el = e.currentTarget; atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 4; }} aria-label="Classement, {ranked.length} membres">
    {#each ranked as m, i (m.id)}
      <li class="rank__row" class:me={m.id === data.user.id}>
        <span class="rank__pos">{i + 1}</span>
        <a href="/membres/{m.id}" class="rank__who" aria-label="Profil de {m.prenom} {m.nom}"><Avatar user={m} px={36} /></a>
        <div class="rank__body">
          <p class="rank__name"><a href="/membres/{m.id}"><strong>{m.prenom} {m.nom}</strong></a><span>{score(m)}/{out} j</span></p>
          <DayStrip days={m.days} today={upTo} small />
        </div>
      </li>
    {/each}
  </ol>
  {#if ranked.length > 5}<p class="rank__hint">{ranked.length} membres · fais défiler pour voir la suite</p>{/if}
</div>

<style>
  .tabs{margin-top:1.75rem;display:inline-flex;padding:4px;border-radius:12px;border:1px solid var(--line)}
  .tabs button{height:36px;padding:0 1rem;border-radius:9px;font-size:.9rem;font-weight:500;color:var(--muted)}
  .tabs button.on{background:color-mix(in oklab,var(--ink) 9%,transparent);color:var(--ink)}

  .rank{--row:4.75rem;margin-top:1.25rem;list-style:none;display:grid;max-height:calc(var(--row) * 5);overflow-y:auto;overscroll-behavior:contain;
    border-top:1px solid var(--line);scrollbar-width:thin;scrollbar-color:var(--line-strong) transparent}
  .rank:focus-visible{outline:2px solid var(--line-strong);outline-offset:4px}
  .rank.more{-webkit-mask-image:linear-gradient(#000 calc(100% - 2.5rem),transparent);mask-image:linear-gradient(#000 calc(100% - 2.5rem),transparent)}
  .rank__row{height:var(--row);display:grid;grid-template-columns:1.6rem auto 1fr;align-items:center;gap:.85rem;border-bottom:1px solid var(--line)}
  .rank__hint{margin-top:.75rem;font-size:.82rem;color:var(--muted);text-align:center}
  .rank__pos{font-weight:600;color:var(--muted);font-variant-numeric:tabular-nums;text-align:center}
  .rank__row:nth-child(-n+3) .rank__pos{color:var(--ink)}
  .rank__body{min-width:0;display:grid;gap:.5rem}
  .rank__name{display:flex;justify-content:space-between;gap:.75rem;font-size:.95rem}
  .rank__name strong{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .rank__name a{min-width:0;overflow:hidden}
  .rank__name a:hover strong{text-decoration:underline;text-underline-offset:3px}
  .rank__row.me .rank__name strong::after{content:" (toi)";font-weight:400;color:var(--muted)}
  .rank__name span{color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap}
</style>
