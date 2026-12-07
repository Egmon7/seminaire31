/// <reference lib="webworker" />
import { version } from '$app/env';

// Seul rôle : si le serveur ne répond pas (redémarrage, mise à jour), montrer une page
// qui patiente et se recharge toute seule, au lieu de l'erreur du navigateur.
const CACHE = `mela-${version}`;
const OFFLINE = '/hors-ligne.html';
const DOWN = [502, 503, 504];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll([OFFLINE, '/images/verre.webp'].map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const offline = async (fallback) => (await caches.match(OFFLINE)) ?? fallback ?? Response.error();

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method === 'GET' && url.origin === location.origin && url.pathname === '/images/verre.webp') {
    event.respondWith(fetch(request).catch(async () => (await caches.match(request)) ?? Response.error()));
    return;
  }
  if (request.mode !== 'navigate' || request.method !== 'GET') return;

  event.respondWith(
    fetch(request)
      .then((res) => (DOWN.includes(res.status) ? offline(res) : res))
      .catch(() => offline()),
  );
});
