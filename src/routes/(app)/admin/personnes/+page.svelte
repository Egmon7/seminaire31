<script>
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import Avatar from '#lib/components/Avatar.svelte';
  import { clock } from '#lib/day.js';
  import { fit } from '#lib/images.js';

  let { data } = $props();

  const shift = (key, n) => {
    const d = new Date(`${key}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  };
  const label = (key) => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${key}T12:00:00Z`));

  const people = $derived(data.people);
  const dayNum = $derived(data.day.slice(5, 7) === '12' ? Number(data.day.slice(8)) : null);
  const name = (u) => `${u.prenom} ${u.nom}`;

  const text = $derived([
    page.url.origin,
    `MELA 31 — ${dayNum ? `Jour ${dayNum} · ` : ''}${label(data.day)}`,
    `${people.length} personne${people.length > 1 ? 's ont' : ' a'} envoyé sa photo du jour :`,
    '',
    ...people.map((p, i) => `${i + 1}. ${name(p.user)}`),
  ].join('\n'));

  let copied = $state(false);
  let copyError = $state(false);
  let timer;
  async function copy() {
    copyError = false;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ancien navigateur ou page non sécurisée : on passe par une zone de texte cachée.
      const t = Object.assign(document.createElement('textarea'), { value: text });
      t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.append(t); t.select();
      const ok = document.execCommand('copy');
      t.remove();
      if (!ok) { copyError = true; return; }
    }
    copied = true;
    clearTimeout(timer);
    timer = setTimeout(() => (copied = false), 2500);
  }

  let box = $state();
  let shown = $state(null);
  function show(p) {
    shown = { p, i: 0 };
    box.showModal();
  }
</script>

<svelte:head><title>Personnes — Administration MELA-31</title></svelte:head>

<div class="adm-bar">
  <h1 class="adm-h">Personnes <span class="muted">({people.length})</span></h1>
  <div class="days">
    <a class="adm-btn" href="?jour={shift(data.day, -1)}" aria-label="Jour précédent">←</a>
    <input class="adm-input" type="date" value={data.day} max={data.todayKey} aria-label="Choisir le jour"
      onchange={(e) => e.currentTarget.value && goto(`?jour=${e.currentTarget.value}`)} />
    {#if data.day < data.todayKey}<a class="adm-btn" href="?jour={shift(data.day, 1)}" aria-label="Jour suivant">→</a>{/if}
  </div>
</div>
<p class="muted day">
  {dayNum ? `Jour ${dayNum} · ` : ''}{label(data.day)}{data.day === data.todayKey ? ' (aujourd’hui)' : ''} — ceux qui ont envoyé leur photo du jour, dans l’ordre d’arrivée.
</p>

{#if people.length === 0}
  <p class="adm-empty">Personne n’a envoyé de photo du jour ce jour-là.</p>
{:else}
  <ol class="people">
    {#each people as p, i (p.id)}
      <li class="person">
        <span class="num">{i + 1}</span>
        <a class="adm-who" href="/admin/membres/{p.user.id}">
          <Avatar user={p.user} px={34} />
          <span>
            <strong>{name(p.user)}</strong>
            <small>{clock(p.createdAt)}{p.area ? ` · ${p.area}` : ''}</small>
          </span>
        </a>
        <button type="button" class="see" onclick={() => show(p)}>Voir photo{p.photos.length > 1 ? 's' : ''}</button>
      </li>
    {/each}
  </ol>
{/if}

<div class="share">
  <button type="button" class="btn-primary" onclick={copy} disabled={people.length === 0}>{copied ? 'Liste copiée ✓' : 'Copier la liste'}</button>
  <a class="adm-btn" class:off={people.length === 0} href="https://wa.me/?text={encodeURIComponent(text)}" target="_blank" rel="noopener noreferrer">Envoyer sur WhatsApp</a>
</div>
{#if copyError}<p class="field__error" role="alert">La copie a échoué. Sélectionne la liste à la main.</p>{/if}

<dialog class="photo" bind:this={box} onclose={() => (shown = null)} onclick={(e) => e.target === box && box.close()}>
  {#if shown}
    {@const pics = shown.p.photos}
    <header>
      <strong>{name(shown.p.user)}</strong>
      <span class="muted">{clock(shown.p.createdAt)}{shown.p.area ? ` · ${shown.p.area}` : ''}</span>
      <button type="button" class="x" aria-label="Fermer" onclick={() => box.close()}>×</button>
    </header>
    <div class="frame">
      <img src={fit(pics[shown.i].url, 1200)} alt="Photo {shown.i + 1} de {shown.p.user.prenom}" />
      {#if pics.length > 1}
        <button type="button" class="nav nav--prev" aria-label="Photo précédente" disabled={shown.i === 0} onclick={() => shown.i--}>‹</button>
        <button type="button" class="nav nav--next" aria-label="Photo suivante" disabled={shown.i === pics.length - 1} onclick={() => shown.i++}>›</button>
        <span class="count">{shown.i + 1}/{pics.length}</span>
      {/if}
    </div>
    {#if shown.p.caption}<p class="caption">{shown.p.caption}</p>{/if}
  {/if}
</dialog>

<style>
  .days{display:flex;gap:.4rem;align-items:center}
  .days .adm-input{width:auto}
  .day{margin:-.5rem 0 1rem;font-size:.9rem;line-height:1.5}

  .people{list-style:none;margin:0;padding:.25rem;max-height:min(60svh,34rem);overflow-y:auto;overscroll-behavior:contain;
    border:1px solid var(--line);border-radius:1rem;background:var(--bg-2)}
  .person{display:flex;align-items:center;gap:.75rem;padding:.6rem .7rem;border-bottom:1px solid var(--line)}
  .person:last-child{border-bottom:0}
  .num{width:1.6rem;flex-shrink:0;text-align:right;color:var(--muted);font-size:.85rem;font-variant-numeric:tabular-nums}
  .person .adm-who{flex:1}
  .see{flex-shrink:0;font-size:.85rem;font-weight:500;color:var(--accent);padding:.35rem .5rem;border-radius:.6rem;text-decoration:underline;text-underline-offset:3px}
  .see:hover{background:color-mix(in oklab,var(--ink) 5%,transparent)}

  .share{display:flex;flex-wrap:wrap;gap:.6rem;margin-top:1rem}
  .share .btn-primary{height:42px}
  .share .adm-btn{height:42px}
  .off{pointer-events:none;opacity:.5}

  .photo{width:min(34rem,calc(100vw - 1.5rem));max-height:calc(100svh - 1.5rem);margin:auto;padding:0;border:1px solid var(--line);border-radius:1.1rem;
    background:var(--bg-2);color:var(--ink);overflow:hidden}
  .photo::backdrop{background:rgba(0,5,16,.6)}
  .photo header{display:flex;align-items:baseline;gap:.6rem;padding:.9rem 3.25rem .9rem 1rem;position:relative}
  .photo header strong{font-weight:600}
  .photo header .muted{font-size:.85rem}
  .x{position:absolute;top:.5rem;right:.5rem;width:36px;height:36px;border-radius:50%;font-size:1.4rem;line-height:1;background:color-mix(in oklab,var(--ink) 8%,transparent)}
  .frame{position:relative;display:grid;place-items:center;background:var(--bg)}
  .frame img{display:block;max-width:100%;max-height:min(70svh,36rem);object-fit:contain}
  .nav{position:absolute;top:50%;translate:0 -50%;width:36px;height:36px;border-radius:50%;background:rgba(0,5,16,.7);color:#fff;font-size:1.3rem;line-height:1}
  .nav--prev{left:.6rem}
  .nav--next{right:.6rem}
  .nav:disabled{opacity:0;pointer-events:none}
  .count{position:absolute;top:.6rem;left:.6rem;padding:.15rem .5rem;border-radius:999px;background:rgba(0,5,16,.7);color:#fff;font-size:.75rem}
  .caption{padding:.8rem 1rem 1rem;font-size:.92rem;line-height:1.5;white-space:pre-line;overflow-wrap:anywhere}
</style>
