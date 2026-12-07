<script>
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import Logo from '#lib/components/Logo.svelte';
  import Intro from '#lib/components/Intro.svelte';
  import { BEERS } from '#lib/data/beers.js';
  import Avatar from '#lib/components/Avatar.svelte';
  import ThemeToggle from '#lib/components/ThemeToggle.svelte';
  import { isAdmin } from '#lib/roles.js';
  import { adminLinks, isOn } from '#lib/admin-nav.js';
  import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';

  let { data, children } = $props();

  onMount(() => {
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 1500));
    const id = idle(() => {
      for (const b of BEERS) { const img = new Image(); img.decoding = 'async'; img.src = b.img; }
      import('#lib/three/bottle.js').catch(() => {});
    }, { timeout: 5000 });
    return () => (window.cancelIdleCallback ?? clearTimeout)(id);
  });


  const NAV = [
    { href: '/carte', label: 'Carte', icon: 'pin' },
    { href: '/fil', label: "Aujourd'hui", icon: 'sun' },
    { href: '/classement', label: 'Classement', icon: 'bars' },
  ];
  const RAIL = $derived([
    ...NAV,
    { href: '/evenements', label: 'Événements', icon: 'cal' },
    ...(isAdmin(data.user) ? [{ href: '/admin', label: 'Administration', icon: 'shield' }] : []),
  ]);
  // Barre du bas (téléphone) : « Aujourd'hui » toujours au centre ; Admin à la place de Profil pour l'équipe
  // (le profil reste accessible par la photo en haut).
  const TABS = $derived([
    { href: '/carte', label: 'Carte', icon: 'pin' },
    { href: '/classement', label: 'Classement', icon: 'bars' },
    { href: '/fil', label: "Aujourd'hui", icon: 'sun' },
    { href: '/evenements', label: 'Événements', icon: 'cal' },
    isAdmin(data.user)
      ? { href: '/admin', label: 'Admin', icon: 'shield' }
      : { href: '/moi', label: 'Profil', icon: 'user' },
  ]);
  const active = (href) => page.url.pathname === href || page.url.pathname.startsWith(href + '/');
  const onMe = $derived(active('/moi'));
  const inAdmin = $derived(isAdmin(data.user) && /^\/admin(\/|$)/.test(page.url.pathname));
</script>

<!-- Page restaurée depuis le cache du navigateur (bouton retour) : on revérifie la session. -->
<svelte:window onpageshow={(e) => e.persisted && location.reload()} />

{#if data.intro}<Intro />{/if}
<ConfirmDialog />

{#snippet icon(name)}
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    {#if name === 'sun'}<circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    {:else if name === 'check'}<path d="M9 6h11M9 12h11M9 18h11" /><path d="M3.5 6l1 1 2-2M3.5 12l1 1 2-2M3.5 18l1 1 2-2" />
    {:else if name === 'user'}<circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
    {:else if name === 'pin'}<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" />
    {:else if name === 'bars'}<path d="M5 20v-6M12 20V5M19 20v-9" />
    {:else if name === 'cal'}<rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" />
    {:else if name === 'shield'}<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z" />
    {:else if name === 'back'}<path d="M15 18l-6-6 6-6" />
    {:else if name === 'home'}<rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
    {:else if name === 'users'}<circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .7 3.2 2.4 3.5 5.2" />
    {:else if name === 'image'}<rect x="3.5" y="4.5" width="17" height="15" rx="2" /><circle cx="9" cy="10" r="1.8" /><path d="M20.5 16l-5-5-9 8.5" />
    {:else if name === 'flag'}<path d="M5 21V4M5 4h11l-2 4 2 4H5" />
    {:else if name === 'megaphone'}<path d="M4 10v4h3l6 4V6L7 10H4zM16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11" />
    {:else if name === 'list'}<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
    {:else if name === 'sliders'}<path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" />
    {:else if name === 'out'}<path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3M16 17l5-5-5-5M21 12H9" />
    {/if}
  </svg>
{/snippet}

<div class="app">
  <aside class="rail">
    <div class="rail__top"><Logo href="/fil" /><ThemeToggle /></div>
    {#if inAdmin}
      <nav class="rail__nav rail__nav--admin" aria-label="Administration">
        <a href="/fil" class="rail__back">{@render icon('back')}<span>Espace membre</span></a>
        <p class="rail__label">{page.data.isSuper ? 'Super administration' : 'Administration'}</p>
        {#each adminLinks(page.data.isSuper, page.data.openReports) as n}
          <a href={n.href} class="rail__link" class:on={isOn(n, page.url.pathname)} aria-current={isOn(n, page.url.pathname) ? 'page' : undefined}>
            {@render icon(n.icon)}<span>{n.label}</span>
            {#if n.badge}<span class="rail__badge">{n.badge}</span>{/if}
          </a>
        {/each}
      </nav>
    {:else}
      <nav class="rail__nav" aria-label="Navigation principale">
        {#each RAIL as n}
          <a href={n.href} class="rail__link" class:on={active(n.href)} aria-current={active(n.href) ? 'page' : undefined}>
            {@render icon(n.icon)}<span>{n.label}</span>
          </a>
        {/each}
      </nav>
    {/if}
    <div class="rail__foot">
      <a href="/moi" class="rail__me" class:on={onMe} aria-current={onMe ? 'page' : undefined}>
        <Avatar user={data.user} px={34} />
        <span class="rail__who">
          <strong>{data.user.prenom} {data.user.nom}</strong>
          <small>{data.user.role === 'super_admin' ? 'Super admin' : data.user.role === 'admin' ? 'Administrateur' : 'Mon profil'}</small>
        </span>
      </a>
      <form method="POST" action="/deconnexion">
        <button class="rail__out" aria-label="Se déconnecter" title="Se déconnecter">{@render icon('out')}</button>
      </form>
    </div>
  </aside>

  <header class="topbar">
    <Logo href="/fil" />
    <div class="topbar__right">
      <ThemeToggle />
      <a href="/moi" class="topbar__me" class:on={onMe} aria-label="Mon profil" aria-current={onMe ? 'page' : undefined}>
        <Avatar user={data.user} px={32} />
      </a>
      <form method="POST" action="/deconnexion">
        <button class="topbar__out" aria-label="Se déconnecter" title="Se déconnecter">{@render icon('out')}</button>
      </form>
    </div>
  </header>

  <div class="app__main">{@render children()}</div>

  <nav class="tabbar" aria-label="Navigation principale">
    {#each TABS as n}
      <a href={n.href} class="tab" class:on={active(n.href)} class:tab--main={n.href === '/fil'} aria-current={active(n.href) ? 'page' : undefined}>
        {@render icon(n.icon)}
        <span class="tab__label">{n.label}</span>
      </a>
    {/each}
  </nav>
</div>
