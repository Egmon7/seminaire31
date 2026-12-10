<script>
  import BottleViewer from '#lib/components/BottleViewer.svelte';
  import { reveal, countUp } from '#lib/actions.js';
  import { BEERS } from '#lib/data/beers.js';
  import { page } from '$app/state';

  let { data } = $props();
  const home = $derived(data.home);

  const fmt = new Intl.NumberFormat('fr-FR');

  const SEO = {
    title: 'Séminaire MELA 31 — Kinshasa, décembre 2026 | MELA-31',
    description: 'MELA 31, le séminaire de décembre à Kinshasa : chaque jour, partage la photo de ta boisson du jour, suis ton classement et celui de la communauté, et retrouve les événements du mois.',
  };
  // Données structurées (Google) : le site et son nom, sans rien d'inventé.
  const jsonLd = (origin) => ({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'MELA-31',
    alternateName: ['MELA 31', 'Séminaire MELA 31'],
    url: `${origin}/`,
    inLanguage: 'fr',
    description: SEO.description,
  });

  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { month: 'numeric', day: 'numeric', timeZone: 'Africa/Kinshasa' })
    .formatToParts(new Date()).map((p) => [p.type, p.value]));
  const dayLabel = parts.month === '12' ? `Décembre · jour ${parts.day} sur 31` : 'Rendez-vous en décembre';

  let scrollY = $state(0);
  let innerHeight = $state(800);
  const dim = $derived(scrollY > innerHeight * 0.45);

  const STEPS = [
    { title: 'Rejoins la communauté', text: 'Crée ton compte et retrouve tes amis sur la plateforme.' },
    { title: 'Partage ton moment', text: 'Publie une photo de ta boisson et indique, si tu le souhaites, où tu te trouves.' },
    { title: 'Consulte les participations', text: 'Retrouve les membres qui ont participé et découvre le bilan de chaque jour.' },
    { title: 'Discute avec tes proches', text: 'Échange avec tes proches sur la plateforme pour vous retrouver.' },
  ];

  const max = $derived(Math.max(1, ...(home?.week ?? []).map((w) => w.n)));
  const weekTotal = $derived((home?.week ?? []).reduce((a, w) => a + w.n, 0));
</script>

<svelte:head>
  <title>{SEO.title}</title>
  <meta name="description" content={SEO.description} />
  <link rel="canonical" href="{page.url.origin}/" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="{page.url.origin}/" />
  <meta property="og:title" content={SEO.title} />
  <meta property="og:description" content={SEO.description} />
  <meta property="og:image" content="{page.url.origin}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="Séminaire MELA 31 — Kinshasa, décembre 2026" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={SEO.title} />
  <meta name="twitter:description" content={SEO.description} />
  <meta name="twitter:image" content="{page.url.origin}/og.png" />
  {@html `<script type="application/ld+json">${JSON.stringify(jsonLd(page.url.origin))}</script>`}
  <link rel="preload" as="image" type="image/webp" href={BEERS[0].img} />
</svelte:head>

<svelte:window bind:scrollY bind:innerHeight />

<div class="viewer" class:dim>
  <BottleViewer />
</div>

<main>
  <section id="top" class="hero">
    <div class="container">
      <div class="hero__content">
        <div class="intro">
          <p class="hero__day fade-in"><span class="hero__dot"></span>{dayLabel}</p>
          <h1 class="hero__title">
            <span class="line"><span class="word">SEMINAIRE</span></span>
            <span class="line"><span class="word accent" style="--d:.2s">MELA 31</span></span>
          </h1>
          <div class="fade-in" style="--d:.45s">
            <p class="intro__text">Qui seront ceux qui boiront tout au long de ce mois de décembre&nbsp;?</p>
          </div>
          <div class="hero__actions fade-in" style="--d:.6s">
            {#if page.data?.user}
              <a href="/fil" class="btn-primary btn-lg">Aller à mon fil</a>
            {:else}
              <a href="/connexion" class="btn-primary btn-lg">Se connecter</a>
            {/if}
          </div>
        </div>
      </div>
    </div>
  </section>

  <section id="comment" class="how">
    <div class="container"><div class="col">
      <h2 class="h2">Comment ça marche&nbsp;?</h2>
      <p class="how__intro">Le fonctionnement de la plateforme en quatre étapes.</p>
      <div class="how__grid">
        {#each STEPS as s, i}
          <article class="step" use:reveal style="--d:{i * 0.08}s">
            <p class="step__num">{String(i + 1).padStart(2, '0')}</p>
            <h3 class="step__title">{s.title}</h3>
            <p class="step__text">{s.text}</p>
          </article>
        {/each}
      </div>
    </div></div>
  </section>

  {#if home}
  <section id="chiffres" class="block">
    <div class="container"><div class="col">
      <h2 class="h2">La communauté en chiffres</h2>
      <p class="block__intro">Mis à jour au fil des participations de décembre.</p>
      <dl class="stats">
        {#each home.stats as s}
          <div class="stat"><dt>{s.label}</dt><dd use:countUp={s.value}>{fmt.format(s.value)}</dd></div>
        {/each}
      </dl>
    </div></div>
  </section>

  <section id="classement" class="block">
    <div class="container"><div class="col">
      <h2 class="h2">Le classement de la communauté</h2>
      <p class="block__intro">Les plus réguliers du mois, et l'activité des sept derniers jours.</p>

      <div class="board">
        <div class="board__panel">
          <h3 class="board__title">Membres les plus actifs</h3>
          <table class="rank">
            <thead><tr><th>#</th><th>Membre</th><th>Jours</th></tr></thead>
            <tbody>
              {#each home.top as m, i}
                <tr><td>{i + 1}</td><td>{m.name}</td><td>{m.days}</td></tr>
              {:else}
                <tr><td colspan="3">Personne pour l'instant.</td></tr>
              {/each}
            </tbody>
          </table>
        </div>
        <div class="board__panel">
          <h3 class="board__title">Participations des 7 derniers jours</h3>
          <div class="week">
            {#each home.week as w, i (w.day)}
              <div class="week__day" class:is-today={i === home.week.length - 1}>
                <span class="week__val">{w.n}</span>
                <span class="week__bar"><span style:height="{Math.max(4, (w.n / max) * 100)}%"></span></span>
                <span class="week__label">{w.label}<br />{w.day}</span>
              </div>
            {/each}
          </div>
          <p class="week__total">{fmt.format(weekTotal)} participations sur ces {home.week.length} jours</p>
        </div>
      </div>

      <a href={page.data?.user ? '/classement' : '/inscription'} class="btn-primary board__cta">{page.data?.user ? 'Voir le classement complet' : 'Rejoindre le classement'}</a>
    </div></div>
  </section>
  {/if}
</main>
