<script>
  import { DAYS_IN_MONTH } from '#lib/day.js';

  let { days = [], today = null, small = false, label = '' } = $props();
  const done = $derived(new Set(days));
</script>

<ol class="strip" class:small aria-label={label || `${done.size} jour${done.size > 1 ? 's' : ''} sur ${DAYS_IN_MONTH}`}>
  {#each { length: DAYS_IN_MONTH } as _, i}
    {@const d = i + 1}
    <li class:done={done.has(d)} class:today={d === today} class:future={today !== null && d > today}
      title="{d} décembre{done.has(d) ? ' · participé' : ''}"></li>
  {/each}
</ol>

<style>
  .strip{display:grid;grid-template-columns:repeat(31,1fr);gap:3px;list-style:none}
  li{aspect-ratio:1/2.6;border-radius:3px;background:color-mix(in oklab,var(--ink) 9%,transparent)}
  li.future{background:color-mix(in oklab,var(--ink) 4%,transparent)}
  li.done{background:var(--ink)}
  li.today{box-shadow:0 0 0 1.5px var(--ink) inset}
  li.today.done{box-shadow:none}
  .small{gap:2px}
  .small li{border-radius:2px;aspect-ratio:1/2}
</style>
