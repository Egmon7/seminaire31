<script>
  import AdminPost from '#lib/components/AdminPost.svelte';

  let { data, form } = $props();
</script>

<svelte:head><title>Signalements — Administration MELA-31</title></svelte:head>

<h1 class="adm-h">Signalements</h1>
<p class="muted lead">Les publications signalées par les membres, les plus signalées en premier. Garde-la en ligne ou supprime-la.</p>

{#if form?.ok}<p class="notice notice--ok" role="status">{form.ok}</p>{/if}
{#if form?.message}<p class="notice notice--error" role="alert">{form.message}</p>{/if}

{#if data.posts.length === 0}
  <p class="adm-empty">Rien à traiter. Aucun signalement en attente.</p>
{:else}
  <div class="list">
    {#each data.posts as post (post.id)}<AdminPost {post} dismiss />{/each}
  </div>
{/if}

<style>
  .lead{margin:.35rem 0 1.25rem;font-size:.92rem}
  .list{display:grid;gap:1rem}
  @media (min-width:900px){.list{grid-template-columns:1fr 1fr;align-items:start}}
</style>
