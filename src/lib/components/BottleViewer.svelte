<script>
  import { onMount } from 'svelte';
  import { fade } from 'svelte/transition';
  import { BEERS } from '#lib/data/beers.js';

  let { minWidth = 0 } = $props();

  const BOTTLE_IN_IMAGE = 0.89;

  let el;
  let current = $state(BEERS[0].id);
  let ready = $state(false);
  let photoHeight = $state(null);

  onMount(() => {
    if (innerWidth < minWidth) return;
    const w = el.clientWidth, h = el.clientHeight;
    if (w && h) {
      const z = innerWidth < 1024 ? 10 : w / h < 0.8 ? 18 : 15;
      const visible = 2 * z * Math.tan((15 * Math.PI) / 180);
      photoHeight = `${((BEERS[0].height ?? 4.5) / visible / BOTTLE_IN_IMAGE) * 100}%`;
    }
    let showcase = null, cancelled = false;
    import('#lib/three/bottle.js').then(({ createShowcase }) => {
      if (cancelled) return;
      showcase = createShowcase(el, {
        beers: BEERS,
        startId: BEERS[0].id,
        getProgress: () => 0,
        onChange: (id) => (current = id),
        onReady: () => (ready = true),
      });
      if (!showcase) ready = false;
    });
    return () => { cancelled = true; showcase?.destroy(); };
  });
</script>

{#each BEERS as b (b.id)}
  <div class="halo" class:on={b.id === current} style:--halo={b.liquid}></div>
{/each}
{#if !ready}
  <div class="bottle-photo" aria-hidden="true" out:fade={{ duration: 350 }}>
    <img src={BEERS[0].img} alt="" width="400" height="600" fetchpriority="high" style:height={photoHeight} />
  </div>
{/if}
<div class="bottle" class:ready bind:this={el} aria-label="Bouteilles en 3D"></div>
