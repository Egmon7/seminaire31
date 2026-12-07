<script>
  import { onMount } from 'svelte';
  import 'leaflet/dist/leaflet.css';
  import { beer } from '#lib/data/beers.js';

  let { places } = $props();

  let mapEl;
  let picked = $state(null);
  const selected = $derived(picked ?? places[0]);
  let failed = $state(false);

  onMount(() => {
    let map;
    import('leaflet').then(({ default: L }) => {
      map = L.map(mapEl, { scrollWheelZoom: false }).setView([-4.345, 15.315], 12);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      let active = null;
      places.forEach((place, i) => {
        const icon = L.divIcon({ className: '', html: `<span class="pin">${place.posts.length}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] });
        const marker = L.marker([place.lat, place.lng], { icon, title: place.name }).addTo(map);
        marker.bindTooltip(place.name, { direction: 'top', offset: [0, -14] });
        const select = () => {
          active?.getElement()?.querySelector('.pin')?.classList.remove('on');
          marker.getElement()?.querySelector('.pin')?.classList.add('on');
          active = marker;
          picked = place;
        };
        marker.on('click', select);
        if (i === 0) select();
      });
    }).catch(() => (failed = true));
    return () => map?.remove();
  });
</script>

<div class="map" bind:this={mapEl} aria-label="Carte de Kinshasa">
  {#if failed}La carte n’a pas pu être chargée.{/if}
</div>

<div class="posts" aria-live="polite">
  <p class="posts__head"><strong>{selected.name}</strong> · {selected.posts.length} publication{selected.posts.length > 1 ? 's' : ''}</p>
  <ul class="posts__list">
    {#each selected.posts as p}
      <li class="post">
        <img class="post__img" src={beer(p.drink).img} alt={beer(p.drink).name} loading="lazy" />
        <div>
          <p class="post__meta"><strong>{p.who}</strong> · {beer(p.drink).name}</p>
          <p class="post__text">{p.text}</p>
          <p class="post__when">{p.when}</p>
        </div>
      </li>
    {/each}
  </ul>
</div>

<style>
  .map{margin-top:2.25rem;height:420px;border-radius:1.1rem;overflow:hidden;border:1px solid var(--line);background:var(--bg-2)}
  @media(max-width:639px){.map{height:340px}}
  :global(html:not([data-theme="light"])) .map :global(.leaflet-tile-pane){filter:invert(1) hue-rotate(180deg) brightness(.82) contrast(.92) saturate(.35)}
  .map :global(.pin){display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--ink);color:var(--btn-text);
    font:700 .8rem/1 "Inter",sans-serif;border:2px solid var(--bg);box-shadow:0 2px 10px rgba(0,0,0,.6);cursor:pointer}
  .map :global(.pin.on){background:var(--accent)}

  .posts{margin-top:1.25rem}
  .posts__head{font-size:.95rem;color:var(--muted)}
  .posts__head strong{color:var(--ink)}
  .posts__list{margin-top:.75rem;display:grid;gap:.6rem}
  .post{display:flex;gap:1rem;align-items:center;padding:.85rem 1rem;border:1px solid var(--line);border-radius:.9rem;background:var(--bg-2)}
  .post__img{width:34px;height:62px;object-fit:contain;flex-shrink:0}
  .post__meta{font-size:.9rem;color:var(--muted)}
  .post__meta strong{color:var(--ink);font-weight:600}
  .post__text{margin-top:.2rem;line-height:1.5}
  .post__when{margin-top:.25rem;font-size:.8rem;color:var(--muted)}
</style>
