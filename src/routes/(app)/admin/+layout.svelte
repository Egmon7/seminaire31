<script>
  import { page } from '$app/state';
  import { adminLinks, isOn } from '#lib/admin-nav.js';

  let { data, children } = $props();
  const links = $derived(adminLinks(data.isSuper, data.openReports));
</script>

<div class="adm app-page app-page--wide">
  <!-- Téléphone : onglets en haut. Ordinateur : ils sont dans la colonne de gauche. -->
  <div class="adm__mobile">
    <a href="/fil" class="adm__back">← Retour</a>
    <p class="eyebrow">{data.isSuper ? 'Super administration' : 'Administration'}</p>
    <nav class="adm__nav" aria-label="Administration">
      {#each links as l}
        <a href={l.href} class:on={isOn(l, page.url.pathname)} aria-current={isOn(l, page.url.pathname) ? 'page' : undefined}>
          {l.label}{#if l.badge}<span class="adm__badge">{l.badge}</span>{/if}
        </a>
      {/each}
    </nav>
  </div>
  {@render children()}
</div>

<style>
  .adm__back{display:inline-block;margin-bottom:.75rem;color:var(--muted);font-size:.9rem}
  /* Tous les onglets visibles d'un coup : ils passent à la ligne au lieu de défiler. */
  .adm__nav{display:flex;flex-wrap:wrap;gap:.4rem;margin:.75rem 0 1.5rem}
  .adm__nav a{padding:.45rem .8rem;border-radius:999px;border:1px solid var(--line-strong);color:var(--muted);font-size:.88rem;font-weight:500;white-space:nowrap}
  .adm__nav a:hover{color:var(--ink)}
  .adm__nav a.on{color:var(--btn-text);background:var(--ink);border-color:var(--ink)}
  .adm__badge{display:inline-block;min-width:1.3rem;margin-left:.4rem;padding:0 .35rem;border-radius:999px;background:var(--danger);color:#fff;font-size:.75rem;line-height:1.3rem;text-align:center}
  @media (min-width:900px){.adm__mobile{display:none}}

  /* éléments communs aux pages admin */
  .adm :global(.adm-h){font-size:1.35rem;font-weight:600;letter-spacing:-.02em}
  .adm :global(.adm-bar){display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.75rem;margin-bottom:1.25rem}
  .adm :global(.adm-table){width:100%;border-collapse:collapse;font-size:.92rem}
  .adm :global(.adm-table th){text-align:left;font-weight:500;color:var(--muted);font-size:.8rem;padding:.5rem .6rem;border-bottom:1px solid var(--line)}
  .adm :global(.adm-table td){padding:.7rem .6rem;border-bottom:1px solid var(--line);vertical-align:middle}
  .adm :global(.adm-table tr:last-child td){border-bottom:0}
  .adm :global(.adm-scroll){overflow-x:auto;border:1px solid var(--line);border-radius:1rem;background:var(--bg-2)}
  .adm :global(.adm-input),.adm :global(.adm-select),.adm :global(.adm-textarea){width:100%;padding:.6rem .8rem;border-radius:10px;font:inherit;font-size:.95rem;color:var(--ink);background:var(--field-bg);border:1px solid var(--line-strong)}
  .adm :global(.adm-textarea){resize:vertical;min-height:5rem}
  .adm :global(.adm-input:focus),.adm :global(.adm-select:focus),.adm :global(.adm-textarea:focus){outline:none;border-color:color-mix(in oklab,var(--ink) 45%,transparent)}
  .adm :global(.adm-label){display:block;margin-bottom:.4rem;font-size:.85rem;font-weight:500}
  .adm :global(.adm-btn){display:inline-flex;align-items:center;justify-content:center;height:38px;padding:0 .9rem;border-radius:10px;font-size:.88rem;font-weight:500;border:1px solid var(--line-strong);color:var(--ink);background:transparent;cursor:pointer;white-space:nowrap}
  .adm :global(.adm-btn:hover){background:color-mix(in oklab,var(--ink) 5%,transparent)}
  .adm :global(.adm-btn:disabled){opacity:.5;cursor:not-allowed}
  .adm :global(.adm-btn--danger){color:var(--error-strong);border-color:color-mix(in oklab,var(--danger) 45%,transparent)}
  .adm :global(.adm-btn--danger:hover){background:color-mix(in oklab,var(--danger) 8%,transparent)}
  .adm :global(.adm-tag){display:inline-block;padding:.1rem .5rem;border-radius:999px;font-size:.75rem;font-weight:500;border:1px solid var(--line-strong);color:var(--muted);white-space:nowrap}
  .adm :global(.adm-tag--warn){color:var(--warn);border-color:currentColor}
  .adm :global(.adm-tag--bad){color:var(--error-strong);border-color:currentColor}
  .adm :global(.adm-tag--ok){color:var(--accent);border-color:currentColor}
  .adm :global(.adm-empty){padding:2rem 1rem;text-align:center;color:var(--muted)}
  .adm :global(.adm-who){display:flex;align-items:center;gap:.6rem;min-width:0}
  .adm :global(.adm-who strong){font-weight:500}
  .adm :global(.adm-who small){display:block;color:var(--muted);font-size:.8rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
</style>
