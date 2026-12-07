<script>
  import '../app.css';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { replaceState } from '$app/navigation';
  import { LOGOUT_KEY, announceLogout } from '#lib/logout.js';
  let { children } = $props();

  // Arrivée juste après une déconnexion : la session est déjà effacée, on prévient les autres onglets.
  onMount(() => {
    if (!page.url.searchParams.has('deconnecte')) return;
    announceLogout();
    replaceState('/', {});
  });
</script>

<svelte:window onstorage={(e) => e.key === LOGOUT_KEY && location.reload()} />

{@render children()}
