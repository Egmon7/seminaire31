<script>
  import BottleViewer from '#lib/components/BottleViewer.svelte';
  import { reveal, countUp } from '#lib/actions.js';
  import { STATS, MEMBERS, WEEK } from '#lib/data/demo.js';
  import { BEERS } from '#lib/data/beers.js';
  import { SHOW_STATS } from '#lib/config.js';
  import { page } from '$app/state';

  const fmt = new Intl.NumberFormat('fr-FR');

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

  const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  const wd = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'Africa/Kinshasa' }).format(new Date());
  const today = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(wd);
  const max = Math.max(...WEEK);
  const sinceMonday = WEEK.slice(0, today + 1).reduce((a, b) => a + b, 0);
</script>

<svelte:head>
  <title>MELA-31 — Séminaire</title>
  <meta name="description" content="MELA-31 — la plateforme du séminaire MELA 31." />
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

  {#if SHOW_STATS}
  <section id="chiffres" class="block">
    <div class="container"><div class="col">
      <h2 class="h2">La communauté en chiffres</h2>
      <p class="block__intro">Mis à jour au fil des participations de décembre.</p>
      <dl class="stats">
        {#each STATS as s}
          <div class="stat"><dt>{s.label}</dt><dd use:countUp={s.value}>{fmt.format(s.value)}</dd></div>
        {/each}
      </dl>
    </div></div>
  </section>

  <section id="classement" class="block">
    <div class="container"><div class="col">
      <h2 class="h2">Le classement de la communauté</h2>
      <p class="block__intro">Les plus réguliers du mois, et l'activité de la semaine.</p>

      <div class="board">
        <div class="board__panel">
          <h3 class="board__title">Membres les plus actifs</h3>
          <table class="rank">
            <thead><tr><th>#</th><th>Membre</th><th>Jours</th><th>Particip.</th></tr></thead>
            <tbody>
              {#each MEMBERS as m, i}
                <tr><td>{i + 1}</td><td>{m.name}</td><td>{m.days}</td><td>{m.count}</td></tr>
              {/each}
            </tbody>
          </table>
        </div>
        <div class="board__panel">
          <h3 class="board__title">Participations de la semaine</h3>
          <div class="week">
            {#each WEEK as v, i}
              {@const future = i > today}
              <div class="week__day" class:is-today={i === today} class:is-future={future}>
                <span class="week__val">{future ? '—' : v}</span>
                <span class="week__bar"><span style:height="{future ? 0 : Math.max(4, (v / max) * 100)}%"></span></span>
                <span class="week__label">{DAYS[i]}</span>
              </div>
            {/each}
          </div>
          <p class="week__total">{fmt.format(sinceMonday)} participations depuis lundi</p>
        </div>
      </div>

      <a href="/inscription" class="btn-primary board__cta">Voir le classement</a>
    </div></div>
  </section>
  {/if}
</main>
