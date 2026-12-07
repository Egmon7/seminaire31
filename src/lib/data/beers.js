export const BEERS = [
  { id: 'heineken', name: 'Heineken',   liquid: '#1d4a2a', img: '/images/heineken.webp', height: 4.5 },
  { id: 'castel',   name: 'Castel',     liquid: '#5c4718', img: '/images/castel.webp',   height: 4.5 },
  { id: 'legende',  name: 'Legend',     liquid: '#553416', img: '/images/legende.webp',  height: 4.6 },
  { id: 'beaufort', name: 'Beaufort',   liquid: '#1f3f29', img: '/images/beaufort.webp', height: 4.6 },
  { id: 'exo',      name: 'Exo Mix',    liquid: '#5a2a36', img: '/images/exo.webp',      height: 3.4 },
  { id: 'turbo',    name: 'Turbo King', liquid: '#4a2118', img: '/images/turbo.webp',    height: 4.6 },
];

export const beer = (id) => BEERS.find((b) => b.id === id) ?? BEERS[0];
