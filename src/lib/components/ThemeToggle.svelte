<script>
  import { page } from '$app/state';
  import { applyTheme } from '#lib/theme.js';

  let { class: cls = '' } = $props();
  let theme = $state(page.data.theme ?? 'light');
  const next = $derived(theme === 'dark' ? 'light' : 'dark');

  function toggle() {
    theme = next;
    applyTheme(theme);
  }
</script>

<button type="button" class="theme-toggle {cls}" onclick={toggle}
  aria-label={next === 'light' ? 'Passer au thème clair' : 'Passer au thème sombre'}
  title={next === 'light' ? 'Thème clair' : 'Thème sombre'}>
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    {#if theme === 'dark'}
      <circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    {:else}
      <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" />
    {/if}
  </svg>
</button>

<style>
  .theme-toggle{display:grid;place-items:center;width:40px;height:40px;border-radius:10px;color:var(--muted);transition:color .15s,background .15s}
  .theme-toggle:hover{color:var(--ink);background:color-mix(in oklab,var(--ink) 6%,transparent)}
  .theme-toggle:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
</style>
