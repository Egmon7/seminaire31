<script>
  import Avatar from '#lib/components/Avatar.svelte';
  import DayStrip from '#lib/components/DayStrip.svelte';

  import { afterNavigate } from '$app/navigation';

  let { data } = $props();

  // Arrivé depuis une autre page du site : « Retour » revient exactement là. Sinon (lien partagé), vers Aujourd'hui.
  let cameFromSite = $state(false);
  afterNavigate(({ from }) => { cameFromSite = !!from; });
  function back(e) {
    if (!cameFromSite) return;
    e.preventDefault();
    history.back();
  }
  const m = $derived(data.member);
  const today = $derived(data.today);
  const since = $derived(new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Africa/Kinshasa' }).format(new Date(m.createdAt)));
</script>

<svelte:head><title>{m.prenom} {m.nom} — MELA-31</title></svelte:head>

<div class="app-page">
  <a href={data.isMe ? '/moi' : '/fil'} class="back" onclick={back}>← Retour</a>

  <header class="who">
    <Avatar user={m} px={96} />
    <div>
      <h1 class="app-title">{m.prenom} {m.nom}</h1>
      {#if m.pseudo}<p class="who__pseudo">@{m.pseudo}</p>{/if}
      <p class="who__since">Membre depuis le {since}</p>
    </div>
  </header>

  {#if m.bio}<p class="who__bio">{m.bio}</p>{/if}

  <section class="section panel">
    <div class="strip-head">
      <h2 class="section__title">Décembre</h2>
      <span class="muted small">{data.days.length} jour{data.days.length > 1 ? 's' : ''} sur 31</span>
    </div>
    <DayStrip days={data.days} today={today.december ? today.day : 0} />
  </section>

  {#if data.isMe}
    <p class="note">C'est ainsi que les autres membres voient ton profil. <a href="/moi/parametres">Modifier</a></p>
  {/if}
</div>

<style>
  .back{display:inline-block;margin-bottom:1rem;font-size:.9rem;color:var(--muted)}
  .back:hover{color:var(--ink)}
  .who{display:flex;align-items:center;gap:1.1rem}
  .who__pseudo{margin-top:.3rem;color:var(--ink);font-weight:500}
  .who__since{margin-top:.2rem;color:var(--muted);font-size:.9rem}
  .who__bio{margin-top:1.25rem;line-height:1.6;max-width:36rem}
  .strip-head{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:.9rem}
  .note{margin-top:1.5rem;color:var(--muted);font-size:.9rem}
  .note a{color:var(--ink);text-decoration:underline;text-underline-offset:3px}
</style>
