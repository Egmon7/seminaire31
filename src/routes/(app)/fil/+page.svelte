<script>
  import DayStrip from '#lib/components/DayStrip.svelte';
  import PostCard from '#lib/components/PostCard.svelte';
  import { longDate } from '#lib/day.js';
  import { fit } from '#lib/images.js';
  import { enhance } from '$app/forms';
  import { invalidateAll } from '$app/navigation';
  import { untrack } from 'svelte';
  import { eventDate } from '#lib/events.js';
  import { REPORT_REASONS } from '#lib/posts.js';

  let { data } = $props();
  const today = $derived(data.today);
  const myDays = $derived(data.myDays ?? []);
  const postedToday = $derived(myDays.includes(today.day));

  let extra = $state([]);
  let next = $state(null);
  let loading = $state(false);
  let loadError = $state(false);
  let sentinel = $state();

  // Rafraîchissement : on garde les publications déjà chargées plus bas,
  // et celles que les nouvelles ont poussées hors de la première page.
  let lastDay = null;
  let prevFirst = [];
  $effect.pre(() => {
    const f = data.feed;
    const day = data.day;
    untrack(() => {
      if (day !== lastDay) {
        lastDay = day; extra = []; next = f.next;
      } else if (extra.length) {
        const ids = new Set(f.posts.map((p) => p.id));
        const oldest = f.posts.at(-1)?.createdAt ?? '';
        extra = [...prevFirst.filter((p) => !ids.has(p.id) && p.createdAt < oldest), ...extra];
      } else {
        next = f.next;
      }
      prevFirst = f.posts;
    });
  });

  // Nouvelles photos sans recharger : toutes les 20 s, et dès qu'on revient sur l'onglet.
  $effect(() => {
    const refresh = () => {
      if (document.visibilityState !== 'visible' || viewer?.open || reportBox?.open) return;
      invalidateAll();
    };
    const id = setInterval(refresh, 20e3);
    document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', refresh); };
  });

  const posts = $derived.by(() => {
    const seen = new Set();
    return [...data.feed.posts, ...extra].filter((p) => !seen.has(p.id) && seen.add(p.id));
  });

  async function more() {
    if (!next || loading) return;
    loading = true; loadError = false;
    try {
      const res = await fetch(`/fil/plus?jour=${data.day}&apres=${encodeURIComponent(next)}`);
      if (!res.ok) throw new Error();
      const page = await res.json();
      extra.push(...page.posts);
      next = page.next;
    } catch {
      loadError = true;
    } finally {
      loading = false;
    }
  }

  // Le fil montre 2 publications ; les suivantes défilent dans le cadre (la page reste courte).
  let scroller = $state();
  let feedEl = $state();
  $effect(() => {
    if (!scroller || !feedEl) return;
    const fitTwo = () => {
      const second = feedEl.children[1];
      const tall = second && (next || feedEl.children.length > 2);
      scroller.style.maxHeight = tall ? `${second.offsetTop + second.offsetHeight + 48}px` : '';
      scroller.classList.toggle('is-limited', !!tall);
    };
    const ro = new ResizeObserver(fitTwo);
    ro.observe(feedEl);
    fitTwo();
    return () => ro.disconnect();
  });

  $effect(() => {
    if (!sentinel) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && !loadError && more(), { root: scroller, rootMargin: '0px 0px 600px 0px' });
    io.observe(sentinel);
    return () => io.disconnect();
  });

  let viewer = $state();
  let shown = $state(null);
  function open(pics, i) {
    shown = { pics, i };
    viewer.showModal();
  }

  let reportBox = $state();
  let reporting = $state(null);
  let reportSending = $state(false);
  let reportError = $state('');
  let reported = $state(new Set());
  let thanks = $state(false);
  function report(post) {
    reporting = post;
    reportError = '';
    reportBox.showModal();
  }
  const sendReport = () => {
    reportSending = true;
    return async ({ result }) => {
      reportSending = false;
      if (result.type === 'success') {
        reported = new Set(reported).add(reporting.id);
        reportBox.close();
        thanks = true;
        setTimeout(() => (thanks = false), 4000);
      } else if (result.type === 'failure') {
        reportError = result.data?.reportError ?? 'Le signalement n’a pas pu être envoyé.';
      } else if (result.type === 'redirect') {
        location.href = result.location;
      } else {
        reportError = 'Le signalement n’a pas pu être envoyé.';
      }
    };
  };
</script>

<svelte:head><title>Aujourd'hui — MELA-31</title></svelte:head>

<div class="app-page">
  <p class="eyebrow">{longDate()}</p>
  <h1 class="app-title">Salut {data.user.prenom}</h1>

  {#each data.announcements as a (a.id)}
    <aside class="annonce">
      <p class="annonce__label">Annonce de l’équipe</p>
      <strong>{a.title}</strong>
      <p>{a.body}</p>
    </aside>
  {/each}

  <section class="today panel">
    <div class="today__head">
      {#if today.december}
        <p class="today__num"><strong>Jour {today.day}</strong> sur 31</p>
      {:else}
        <p class="today__num"><strong>Décembre</strong> arrive bientôt</p>
      {/if}
      <p class="today__count">{myDays.length} jour{myDays.length > 1 ? 's' : ''} pour toi</p>
    </div>
    <DayStrip days={myDays} today={today.december ? today.day : 0} />

    {#if postedToday}
      <p class="today__msg">{data.justPosted ? 'C’est envoyé, ta case du jour est cochée.' : 'Ta photo du jour est envoyée.'} Rendez-vous demain pour la case suivante.</p>
    {:else}
      <p class="today__msg">Ta case du jour est encore vide. Tu as bu aujourd’hui ? Envoie la photo pour la cocher.</p>
      <a href="/publier" class="btn-primary btn-block">Envoyer ma photo du jour</a>
    {/if}

    <p class="extra muted small">Une seule photo par jour. Tes autres photos et vidéos, envoie-les sur le <strong>groupe WhatsApp</strong>.</p>
  </section>

  {#if data.event}
    <a class="event panel" href="/evenements/{data.event.id}">
      <span class="event__label">Prochain événement</span>
      <strong>{data.event.title}</strong>
      <span class="muted">{eventDate(data.event.startsAt)} · {data.event.place}</span>
      <span class="event__going">
        {#if data.event.me}Tu viens{data.event.going > 1 ? `, avec ${data.event.going - 1} autre${data.event.going > 2 ? 's' : ''}` : ''}
        {:else}{data.event.going ? `${data.event.going} personne${data.event.going > 1 ? 's' : ''} vien${data.event.going > 1 ? 'nent' : 't'}` : 'Dis si tu viens'}{/if} →
      </span>
    </a>
    <a class="all-events muted small" href="/evenements">Tous les événements</a>
  {/if}

  <section class="section">
    <div class="feed-head">
      <h2 class="section__title">Les photos du jour</h2>
      {#if posts.length}<span class="muted small">{posts.length}{next ? '+' : ''} publication{posts.length > 1 ? 's' : ''}</span>{/if}
    </div>

    {#if posts.length === 0}
      <p class="empty">Personne n'a encore posté aujourd'hui. <strong>La première photo du jour, c'est peut-être la tienne.</strong></p>
    {:else}
      <div class="feed-scroll" bind:this={scroller}>
      <div class="feed" bind:this={feedEl}>
        {#each posts as post, i (post.id)}
          <PostCard {post} mine={post.user.id === data.user.id} eager={i < 2} onopen={open} onreport={report} reported={reported.has(post.id)} />
        {/each}
      </div>
      {#if next}
        <div class="more" bind:this={sentinel}>
          {#if loadError}
            <button class="btn-secondary" onclick={() => { loadError = false; more(); }}>Réessayer</button>
          {:else}
            <button class="more__btn" onclick={more} disabled={loading}>{loading ? 'Chargement…' : 'Voir plus'}</button>
          {/if}
        </div>
      {:else if posts.length > 3}
        <p class="end">C'est tout pour aujourd'hui.</p>
      {/if}
      </div>
    {/if}
  </section>
</div>

<dialog class="viewer" bind:this={viewer} onclose={() => (shown = null)} onclick={(e) => e.target === viewer && viewer.close()}>
  {#if shown}
    <img src={fit(shown.pics[shown.i].url, 1600)} alt="Photo {shown.i + 1}" />
    <button class="viewer__x" aria-label="Fermer" onclick={() => viewer.close()}>×</button>
    {#if shown.pics.length > 1}
      <button class="viewer__nav viewer__nav--prev" aria-label="Photo précédente" disabled={shown.i === 0} onclick={() => shown.i--}>‹</button>
      <button class="viewer__nav viewer__nav--next" aria-label="Photo suivante" disabled={shown.i === shown.pics.length - 1} onclick={() => shown.i++}>›</button>
      <span class="viewer__count">{shown.i + 1}/{shown.pics.length}</span>
    {/if}
  {/if}
</dialog>

<dialog class="report" bind:this={reportBox} onclose={() => (reporting = null)}>
  {#if reporting}
    <form method="POST" action="?/signaler" use:enhance={sendReport}>
      <h2>Signaler la publication de {reporting.user.prenom}</h2>
      <p class="muted small">L’équipe MELA 31 verra ton signalement. {reporting.user.prenom} ne saura pas que c’est toi.</p>
      <input type="hidden" name="id" value={reporting.id} />
      <fieldset>
        <legend class="sr-only">Raison</legend>
        {#each Object.entries(REPORT_REASONS) as [k, label], i}
          <label class="reason"><input type="radio" name="raison" value={k} required checked={i === 0} /> {label}</label>
        {/each}
      </fieldset>
      <label class="small" for="note">Précision <span class="muted">(facultatif)</span></label>
      <textarea id="note" name="note" rows="2" maxlength="300"></textarea>
      {#if reportError}<p class="field__error" role="alert">{reportError}</p>{/if}
      <div class="report__acts">
        <button type="button" class="btn-secondary" onclick={() => reportBox.close()}>Annuler</button>
        <button class="btn-primary" disabled={reportSending}>{reportSending ? 'Envoi…' : 'Signaler'}</button>
      </div>
    </form>
  {/if}
</dialog>

{#if thanks}<p class="toast" role="status">Merci. L’équipe va regarder.</p>{/if}

<style>
  .annonce{margin-top:1.25rem;padding:1rem 1.1rem;border-radius:1rem;border:1px solid var(--line-strong);border-left:3px solid var(--accent);background:var(--bg-2)}
  .annonce__label{font-size:.75rem;color:var(--muted);text-transform:uppercase;letter-spacing:.06em;margin-bottom:.3rem}
  .annonce strong{display:block;font-weight:600}
  .annonce p:last-child{margin-top:.3rem;line-height:1.55;white-space:pre-line;overflow-wrap:anywhere}

  .event{display:grid;gap:.2rem;margin-top:1rem;transition:border-color .15s}
  .event:hover{border-color:var(--line-strong)}
  .event__label{font-size:.75rem;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}
  .event strong{font-size:1.1rem;font-weight:600}
  .event .muted{font-size:.9rem}
  .event__going{margin-top:.35rem;font-size:.9rem;font-weight:500}
  .all-events{display:inline-block;margin-top:.5rem;text-decoration:underline;text-underline-offset:2px}

  .report{width:min(28rem,calc(100vw - 2rem));margin:auto;padding:1.4rem;border:1px solid var(--line);border-radius:1.1rem;background:var(--bg-2);color:var(--ink)}
  .report::backdrop{background:rgba(0,5,16,.55)}
  .report form{display:grid;gap:.75rem}
  .report h2{font-size:1.1rem;font-weight:600}
  .report fieldset{display:grid;gap:.4rem;border:0;padding:0;margin:0}
  .reason{display:flex;gap:.6rem;align-items:center;padding:.55rem .7rem;border:1px solid var(--line);border-radius:.7rem;cursor:pointer;font-size:.93rem}
  .reason:has(input:checked){border-color:var(--ink)}
  .report textarea{width:100%;padding:.6rem .8rem;border-radius:10px;font:inherit;color:var(--ink);background:var(--field-bg);border:1px solid var(--line-strong);resize:vertical}
  .report__acts{display:flex;gap:.5rem;justify-content:flex-end}
  .sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
  .toast{position:fixed;left:50%;bottom:calc(5.5rem + env(safe-area-inset-bottom));translate:-50% 0;padding:.65rem 1rem;border-radius:999px;background:var(--ink);color:var(--bg);font-size:.9rem;z-index:50}

  .today{margin-top:1.5rem}
  .extra{margin-top:.75rem;padding-top:.85rem;border-top:1px solid var(--line);text-align:center;line-height:1.5}
  .extra strong{color:var(--ink)}
  .today__head{display:flex;align-items:baseline;justify-content:space-between;gap:1rem;margin-bottom:1rem}
  .today__num{font-size:1.05rem;color:var(--muted)}
  .today__num strong{font-size:1.6rem;color:var(--ink);font-weight:600;letter-spacing:-.03em;margin-right:.15rem}
  .today__count{font-size:.85rem;color:var(--muted);white-space:nowrap}
  .today__msg{margin:1.1rem 0 1rem;color:var(--muted);line-height:1.6}

  .feed-head{display:flex;align-items:baseline;justify-content:space-between;gap:1rem}
  .feed-scroll{position:relative;margin-top:1rem;max-width:520px;overflow-y:auto;scrollbar-width:thin}
  .feed-scroll:global(.is-limited){border-bottom:1px solid var(--line)}
  @media(min-width:900px){ .feed-scroll{max-width:820px} }
  .feed{display:grid;gap:.9rem;max-width:520px}
  @media(min-width:900px){ .feed{grid-template-columns:1fr 1fr;max-width:820px;align-items:start} }
  .more{display:grid;place-items:center;padding:1rem 0 .5rem}
  .more__btn{color:var(--muted);font-size:.9rem;padding:.5rem 1rem;border-radius:.7rem}
  .more__btn:hover{color:var(--ink)}
  .end{text-align:center;color:var(--muted);font-size:.85rem;padding:1rem 0 .5rem}

  .viewer{width:100vw;height:100svh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:var(--bg);color:var(--ink)}
  .viewer::backdrop{background:var(--bg)}
  .viewer[open]{display:grid;place-items:center}
  .viewer img{max-width:100vw;max-height:100svh;object-fit:contain}
  .viewer__x{position:absolute;top:max(.75rem,env(safe-area-inset-top));right:.75rem;width:42px;height:42px;border-radius:50%;background:color-mix(in oklab,var(--ink) 10%,transparent);font-size:1.5rem;line-height:1}
  .viewer__nav{position:absolute;top:50%;translate:0 -50%;width:42px;height:42px;border-radius:50%;background:color-mix(in oklab,var(--ink) 10%,transparent);font-size:1.5rem;line-height:1}
  .viewer__nav--prev{left:.75rem}
  .viewer__nav--next{right:.75rem}
  .viewer__nav:disabled{opacity:0;pointer-events:none}
  .viewer__count{position:absolute;bottom:max(1rem,env(safe-area-inset-bottom));left:50%;translate:-50% 0;font-size:.85rem;color:var(--muted)}
</style>
