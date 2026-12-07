<script>
  import { goto } from '$app/navigation';
  import AdminPost from '#lib/components/AdminPost.svelte';

  let { data, form } = $props();

  const shift = (key, n) => {
    const d = new Date(`${key}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  };
  const label = (key) => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${key}T12:00:00Z`));
</script>

<svelte:head><title>Publications — Administration MELA-31</title></svelte:head>

<div class="adm-bar">
  <h1 class="adm-h">Publications <span class="muted">({data.posts.length})</span></h1>
  <div class="days">
    <a class="adm-btn" href="?jour={shift(data.day, -1)}" aria-label="Jour précédent">←</a>
    <input class="adm-input" type="date" value={data.day} max={data.todayKey} aria-label="Choisir le jour"
      onchange={(e) => e.currentTarget.value && goto(`?jour=${e.currentTarget.value}`)} />
    {#if data.day < data.todayKey}<a class="adm-btn" href="?jour={shift(data.day, 1)}" aria-label="Jour suivant">→</a>{/if}
  </div>
</div>
<p class="muted day">{label(data.day)}{data.day === data.todayKey ? ' (aujourd’hui)' : ''}</p>

{#if form?.ok}<p class="notice notice--ok" role="status">{form.ok}</p>{/if}
{#if form?.message}<p class="notice notice--error" role="alert">{form.message}</p>{/if}

{#if data.posts.length === 0}
  <p class="adm-empty">Aucune photo du jour ce jour-là.</p>
{:else}
  <div class="list">
    {#each data.posts as post (post.id)}<AdminPost {post} />{/each}
  </div>
{/if}

<style>
  .days{display:flex;gap:.4rem;align-items:center}
  .days .adm-input{width:auto}
  .day{margin:-.5rem 0 1rem;font-size:.9rem}
  .list{display:grid;gap:1rem;margin-top:1rem}
  @media (min-width:900px){.list{grid-template-columns:1fr 1fr;align-items:start}}
</style>
