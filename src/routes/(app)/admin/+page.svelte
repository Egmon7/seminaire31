<script>
  let { data } = $props();
  const s = $derived(data.stats);
  const today = $derived(data.today);
  const max = $derived(Math.max(1, ...s.december.map((d) => d.n)));
</script>

<svelte:head><title>Administration — MELA-31</title></svelte:head>

<h1 class="adm-h">Vue d’ensemble</h1>

<div class="grid">
  <a class="box" href="/admin/membres?filtre=confirmes">
    <strong>{s.members.confirmes}</strong><span>membres actifs</span>
    {#if s.members.nouveaux}<small>+{s.members.nouveaux} cette semaine</small>{/if}
  </a>
  <a class="box" href="/admin/membres?filtre=non_confirmes">
    <strong>{s.members.attente}</strong><span>e-mail non confirmé</span>
  </a>
  <a class="box" href="/admin/publications">
    <strong>{s.posts.aujourdhui}</strong><span>photos du jour aujourd’hui</span>
    <small>{s.posts.total} publications au total</small>
  </a>
  <a class="box" href="/admin/signalements">
    <strong class:alert={data.openReports > 0}>{data.openReports}</strong><span>publication{data.openReports > 1 ? 's' : ''} signalée{data.openReports > 1 ? 's' : ''}</span>
  </a>
  <a class="box" href="/admin/membres?filtre=suspendus">
    <strong>{s.members.suspendus}</strong><span>compte{s.members.suspendus > 1 ? 's' : ''} suspendu{s.members.suspendus > 1 ? 's' : ''}</span>
  </a>
  <a class="box" href="/admin/activites?voir=evenements">
    <strong>{s.events.avenir}</strong><span>événement{s.events.avenir > 1 ? 's' : ''} à venir</span>
    {#if s.events.inscrits}<small>{s.events.inscrits} « je viens »</small>{/if}
  </a>
</div>

<section class="panel dec">
  <h2>Décembre {today.year}, photos par jour</h2>
  <div class="bars" role="img" aria-label="Nombre de photos du jour pour chaque jour de décembre">
    {#each s.december as d}
      <div class="bar" class:now={today.december && d.day === today.day} title="{d.day} déc. : {d.n}">
        <span class="bar__fill" style:height="{(d.n / max) * 100}%"></span>
        <span class="bar__n">{d.n || ''}</span>
        <span class="bar__d">{d.day}</span>
      </div>
    {/each}
  </div>
</section>

<style>
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:.75rem;margin:1.25rem 0 1.5rem}
  .box{display:flex;flex-direction:column;gap:.15rem;padding:1rem 1.1rem;border:1px solid var(--line);border-radius:1rem;background:var(--bg-2);transition:border-color .15s}
  .box:hover{border-color:var(--line-strong)}
  .box strong{font-size:1.9rem;font-weight:600;letter-spacing:-.03em;line-height:1.1}
  .box strong.alert{color:var(--error-strong)}
  .box span{color:var(--muted);font-size:.9rem}
  .box small{color:var(--muted);font-size:.8rem;margin-top:.2rem}

  .dec h2{font-size:1rem;font-weight:600;margin-bottom:1rem}
  .bars{display:grid;grid-template-columns:repeat(31,1fr);gap:3px;height:160px;align-items:end}
  .bar{position:relative;display:flex;flex-direction:column;justify-content:flex-end;height:100%;padding-bottom:1.3rem}
  .bar__fill{display:block;min-height:2px;border-radius:3px 3px 0 0;background:color-mix(in oklab,var(--ink) 30%,transparent)}
  .bar.now .bar__fill{background:var(--accent)}
  .bar__n{position:absolute;left:0;right:0;bottom:calc(1.3rem + 2px);text-align:center;font-size:.6rem;color:var(--muted);transform:translateY(-100%);display:none}
  .bar__d{position:absolute;bottom:0;left:0;right:0;text-align:center;font-size:.62rem;color:var(--muted)}
  .bar.now .bar__d{color:var(--ink);font-weight:600}
  @media (min-width:700px){.bar__n{display:block;position:static;transform:none;order:-1;margin-bottom:2px}}
</style>
