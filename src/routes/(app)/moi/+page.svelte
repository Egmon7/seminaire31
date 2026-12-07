<script>
  import Avatar from '#lib/components/Avatar.svelte';
  import { isAdmin } from '#lib/roles.js';

  let { data } = $props();
  const u = $derived(data.user);
  const today = $derived(data.today);
  const offset = $derived((new Date(Date.UTC(today.year, 11, 1)).getUTCDay() + 6) % 7);
  const myDays = $derived(new Set(data.myDays ?? []));

  const since = $derived(new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Africa/Kinshasa' }).format(new Date(u.createdAt)));

  const streak = $derived.by(() => {
    let n = 0;
    for (let d = today.day - (myDays.has(today.day) ? 0 : 1); d >= 1 && myDays.has(d); d--) n++;
    return today.december ? n : 0;
  });
</script>

<svelte:head><title>Mon profil — MELA-31</title></svelte:head>

<div class="app-page">
  <header class="me">
    <Avatar user={u} px={72} />
    <div class="me__txt">
      <h1 class="app-title">{u.prenom} {u.nom}</h1>
      <p class="app-sub">{#if u.pseudo}@{u.pseudo} · {/if}Membre depuis le {since}</p>
    </div>
    <div class="me__links">
      <a href="/moi/parametres" class="btn-secondary">Paramètres</a>
      <a href="/membres/{u.id}" class="btn-secondary">Voir mon profil public</a>
      <a href="/evenements" class="btn-secondary">Événements</a>
      {#if isAdmin(u)}<a href="/admin" class="btn-secondary">Administration</a>{/if}
    </div>
  </header>

  <dl class="nums">
    <div><dt>Jours</dt><dd>{myDays.size}<small>/31</small></dd></div>
    <div><dt>Série</dt><dd>{streak}<small> j</small></dd></div>
    <div><dt>Photos</dt><dd>{data.photoCount ?? 0}</dd></div>
  </dl>

  <section class="section">
    <h2 class="section__title">Mon décembre</h2>
    <div class="cal">
      {#each ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as w}<span class="cal__w">{w}</span>{/each}
      {#each { length: offset } as _}<span></span>{/each}
      {#each { length: 31 } as _, i}
        {@const d = i + 1}
        <span class="cal__d" class:done={myDays.has(d)} class:today={today.december && d === today.day}
          class:future={!today.december || d > today.day}>{d}</span>
      {/each}
    </div>
    {#if myDays.size === 0}
      <p class="empty">Ton calendrier est vide pour l'instant. Chaque photo du jour remplit une case, et tu pourras retrouver ici toutes tes soirées de décembre.</p>
    {/if}
  </section>

  <form method="POST" action="/deconnexion" class="section">
    <button class="btn-secondary btn-block">Se déconnecter</button>
  </form>
</div>

<style>
  .me{display:flex;align-items:center;gap:1rem;flex-wrap:wrap}
  .me__txt{flex:1;min-width:12rem}
  .me__txt .app-sub{margin-top:.25rem}
  .me__links{display:flex;gap:.6rem;flex-wrap:wrap}
  @media(max-width:639px){.me__links{width:100%}.me__links a{flex:1}}

  .nums{margin-top:1.75rem;display:grid;grid-template-columns:repeat(3,1fr);border:1px solid var(--line);border-radius:1.1rem}
  .nums div{padding:1rem 1.1rem}
  .nums div + div{border-left:1px solid var(--line)}
  .nums dt{font-size:.8rem;color:var(--muted)}
  .nums dd{margin-top:.25rem;font-size:1.6rem;font-weight:600;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
  .nums small{font-size:.9rem;color:var(--muted);font-weight:500}

  .cal{margin-top:1rem;display:grid;grid-template-columns:repeat(7,1fr);gap:.4rem}
  .cal__w{text-align:center;font-size:.75rem;color:var(--muted);padding-bottom:.25rem}
  .cal__d{display:grid;place-items:center;aspect-ratio:1;border-radius:.7rem;background:color-mix(in oklab,var(--ink) 5%,transparent);font-size:.88rem;font-weight:500;
    font-variant-numeric:tabular-nums}
  .cal__d.future{background:none;border:1px solid var(--line);color:var(--muted)}
  .cal__d.today{box-shadow:0 0 0 1.5px var(--ink) inset}
  .cal__d.done{background:var(--ink);color:var(--btn-text)}
</style>
