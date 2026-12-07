<script>
  import { onMount } from 'svelte';
  import 'leaflet/dist/leaflet.css';
  import { initials } from '#lib/day.js';

  let { people, selected = $bindable(null) } = $props();

  let el;
  let failed = $state(false);
  let markers = [];
  let map;

  onMount(() => {
    import('leaflet').then(({ default: L }) => {
      map = L.map(el, { zoomControl: false, attributionControl: true }).setView([-4.335, 15.3], 12);
      L.control.zoom({ position: 'topright' }).addTo(map);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      markers = people.map((p, i) => {
        const icon = L.divIcon({ className: '', html: `<span class="who">${initials(p)}</span>`, iconSize: [38, 38], iconAnchor: [19, 19] });
        const m = L.marker([p.lat, p.lng], { icon, title: `${p.prenom} · ${p.area}`, keyboard: true }).addTo(map);
        m.on('click', () => (selected = i));
        return m;
      });
      highlight(selected);
    }).catch(() => (failed = true));
    return () => map?.remove();
  });

  function highlight(i) {
    markers.forEach((m, j) => m.getElement()?.querySelector('.who')?.classList.toggle('on', i === j));
    if (i !== null && markers[i] && map) map.flyTo(markers[i].getLatLng(), Math.max(map.getZoom(), 13), { duration: 0.6 });
  }
  $effect(() => highlight(selected));
</script>

<div class="map" bind:this={el} aria-label="Carte des membres visibles">
  {#if failed}<p class="map__fail">La carte n'a pas pu être chargée.</p>{/if}
</div>

<style>
  .map{height:100%;width:100%;background:var(--bg-2)}
  .map__fail{padding:2rem;color:var(--muted)}
  :global(html:not([data-theme="light"])) .map :global(.leaflet-tile-pane){filter:invert(1) hue-rotate(180deg) brightness(.78) contrast(.9) saturate(.3)}
  .map :global(.leaflet-container){font-family:inherit;background:var(--bg-2)}
  .map :global(.who){display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:var(--avatar-bg);color:var(--ink);
    font:600 .78rem/1 "Inter",sans-serif;border:2px solid var(--ink);box-shadow:0 4px 14px rgba(0,0,0,.7);cursor:pointer;transition:transform .2s}
  .map :global(.who.on){background:var(--ink);color:var(--btn-text);transform:scale(1.18)}
  .map :global(.leaflet-control-zoom a){background:var(--bg-2);color:var(--ink);border-color:var(--line-strong)}
  .map :global(.leaflet-control-attribution){background:color-mix(in oklab,var(--bg) 80%,transparent);color:var(--muted)}
  .map :global(.leaflet-control-attribution a){color:var(--muted)}
</style>
