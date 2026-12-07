<script>
  import Logo from './Logo.svelte';
  import ThemeToggle from './ThemeToggle.svelte';
  import { SHOW_STATS } from '#lib/config.js';
  import { page } from '$app/state';

  const user = $derived(page.data?.user);

  let open = $state(false);
  const links = [
    { href: '/#comment', label: 'Comment ça marche' },
    ...(SHOW_STATS ? [
      { href: '/#chiffres', label: 'Chiffres' },
      { href: '/#classement', label: 'Classement' },
    ] : []),
  ];
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (open = false)} />

<header class="header">
  <div class="container header__inner">
    <Logo />
    <nav class="nav">
      {#each links as l}<a href={l.href}>{l.label}</a>{/each}
    </nav>
    <div class="header__end">
      <div class="header__account">
        {#if user}
          <form method="POST" action="/deconnexion"><button class="header__login">Se déconnecter</button></form>
          <a href="/fil" class="btn-primary">Mon fil</a>
        {:else}
          <a href="/connexion" class="header__login">Se connecter</a>
          <a href="/inscription" class="btn-primary">Créer un compte</a>
        {/if}
      </div>
      <ThemeToggle />
      <button class="burger" class:open aria-label="Ouvrir le menu" aria-expanded={open}
        aria-controls="mobileMenu" onclick={() => (open = !open)}>
        <span></span><span></span><span></span>
      </button>
    </div>
  </div>
  <nav class="mobile-menu" class:open id="mobileMenu">
    {#each links as l}<a href={l.href} onclick={() => (open = false)}>{l.label}</a>{/each}
    <div class="mobile-menu__account">
      {#if user}
        <form method="POST" action="/deconnexion"><button class="header__login">Se déconnecter</button></form>
        <a href="/fil" class="btn-primary" onclick={() => (open = false)}>Mon fil</a>
      {:else}
        <a href="/connexion" class="header__login" onclick={() => (open = false)}>Se connecter</a>
        <a href="/inscription" class="btn-primary" onclick={() => (open = false)}>Créer un compte</a>
      {/if}
    </div>
  </nav>
</header>
