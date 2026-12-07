<script>
  import { page } from '$app/state';
  import Logo from '#lib/components/Logo.svelte';

  const DELAY = 6;
  const DELAY_500 = 3;

  const home = $derived(page.data?.user ? '/fil' : '/');
  const homeLabel = $derived(page.data?.user ? 'Aller au fil' : 'Retour à l’accueil');

  // check : on regarde si le serveur répond · wait : il ne répond pas encore
  // leave : retour automatique · stay : on est déjà sur la page d'accueil, on ne boucle pas
  let mode = $state(page.status < 500 ? 'leave' : 'check');
  let left = $state(DELAY);
  let offline = $state(false);
  let canGoBack = $state(false);

  const healthy = async () => {
    try { return (await fetch('/sante', { cache: 'no-store' })).ok; } catch { return false; }
  };

  // Un rechargement automatique par adresse toutes les 15 s au plus : jamais de boucle.
  const reloadOnce = () => {
    const key = `mela-reload:${location.pathname}`;
    const last = Number(sessionStorage.getItem(key) || 0);
    if (Date.now() - last < 15e3) return false;
    sessionStorage.setItem(key, String(Date.now()));
    location.reload();
    return true;
  };

  $effect(() => {
    const status = page.status;
    const target = home;
    const atHome = page.url.pathname === target;
    let stopped = false;
    let timer;
    canGoBack = history.length > 1;

    const leave = () => {
      if (atHome) { mode = 'stay'; return; }
      mode = 'leave';
      left = status >= 500 ? DELAY_500 : DELAY;
      const tick = () => {
        timer = setTimeout(() => {
          if (stopped) return;
          if (--left <= 0) location.replace(target);
          else tick();
        }, 1000);
      };
      tick();
    };

    const waitForServer = () => {
      mode = 'wait';
      offline = !navigator.onLine;
      const retry = async () => {
        clearTimeout(timer);
        if (stopped) return;
        offline = !navigator.onLine;
        if (!offline && (await healthy())) {
          if (!stopped) location.reload();
          return;
        }
        if (!stopped) timer = setTimeout(retry, 3000);
      };
      timer = setTimeout(retry, 3000);
      window.addEventListener('online', retry);
      return () => window.removeEventListener('online', retry);
    };

    let cleanup;
    if (status < 500) {
      leave();
    } else {
      mode = 'check';
      healthy().then((ok) => {
        if (stopped) return;
        if (!ok) cleanup = waitForServer();
        // Le serveur répond : après une coupure on recharge, sinon le souci vient de la page.
        else if (status === 503 && reloadOnce()) return;
        else leave();
      });
    }

    return () => { stopped = true; clearTimeout(timer); cleanup?.(); };
  });

  const text = $derived.by(() => {
    if (mode === 'wait') {
      return offline
        ? { title: 'Pas de connexion internet', body: 'Vérifie ton réseau. La page se recharge toute seule dès qu’il revient.' }
        : { title: 'Le site redémarre', body: 'Ça prend en général quelques secondes. La page se recharge toute seule dès que c’est bon.' };
    }
    if (page.status >= 500) return { title: 'Un souci sur cette page' };
    if (page.status === 404) return { title: 'Cette page n’existe pas', body: 'Le lien est peut-être ancien ou mal recopié.' };
    if (page.status < 500) return { title: 'Page indisponible', body: 'Tu n’as pas accès à cette page.' };
    return { title: 'Un souci sur cette page' };
  });
</script>

<svelte:head>
  <title>{text.title} · MELA-31</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="oops">
  <header class="oops__top"><Logo href={home} /></header>

  <main class="oops__body" aria-live="polite">
    {#if mode === 'wait'}
      <p class="eyebrow">Connexion</p>
      <h1>{text.title}</h1>
      <p class="oops__text">{text.body}</p>
      <p class="oops__note"><span class="oops__dot"></span>Nouvel essai toutes les 3 secondes</p>
      <div class="oops__actions">
        <button type="button" class="btn-primary" onclick={() => location.reload()}>Réessayer</button>
      </div>
    {:else if page.status >= 500}
      <h1>{text.title}</h1>
      <div class="oops__actions">
        <a class="btn-primary" href={home}>Retour à l’accueil</a>
      </div>
    {:else}
      <p class="eyebrow">{page.status === 404 ? 'Erreur 404' : `Erreur ${page.status}`}</p>
      <h1>{text.title}</h1>
      <p class="oops__text">{text.body}</p>
      {#if mode === 'leave'}<p class="oops__note">Retour automatique dans {left} s</p>{/if}
      <div class="oops__actions">
        <a class="btn-primary" href={home}>{homeLabel}</a>
        {#if canGoBack}<button type="button" class="btn-secondary" onclick={() => history.back()}>Page précédente</button>{/if}
      </div>
    {/if}
  </main>
</div>

<style>
  .oops{display:flex;flex-direction:column;min-height:100svh;max-width:80rem;margin:0 auto;padding:1.25rem}
  .oops__body{flex:1;display:flex;flex-direction:column;justify-content:center;width:100%;max-width:30rem;margin:0 auto;padding:3rem 0}
  h1{font-size:clamp(1.6rem,5vw,2.1rem);line-height:1.15;letter-spacing:-.02em;margin:0 0 .6rem}
  .oops__text{color:var(--muted);line-height:1.55;margin:0}
  .oops__note{display:flex;align-items:center;gap:.5rem;margin:1.25rem 0 0;font-size:.9rem;color:var(--muted)}
  .oops__dot{width:8px;height:8px;border-radius:50%;background:var(--accent);animation:blink 1.4s ease-in-out infinite}
  .oops__actions{display:flex;flex-wrap:wrap;gap:.6rem;margin-top:1.75rem}
  @keyframes blink{50%{opacity:.25}}
  @media (prefers-reduced-motion:reduce){.oops__dot{animation:none}}
</style>
