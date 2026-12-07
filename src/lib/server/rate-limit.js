const hits = (globalThis.__melaHits ??= new Map());

// Oublie les compteurs inactifs depuis 24 h (sinon la mémoire grossit avec chaque IP / adresse vue).
const DAY = 864e5;
globalThis.__melaSweep ??= setInterval(() => {
  const now = Date.now();
  for (const [key, list] of hits) if (!list.length || now - list.at(-1) > DAY) hits.delete(key);
}, 60 * 60e3).unref();

const recent = (key, windowMs) => {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  hits.set(key, list);
  return list;
};

export function allow(key, max, windowMs) {
  const list = recent(key, windowMs);
  if (list.length >= max) return false;
  list.push(Date.now());
  return true;
}

export const blocked = (key, max, windowMs) => recent(key, windowMs).length >= max;
export const fail = (key) => recent(key, Infinity).push(Date.now());
export const clear = (key) => hits.delete(key);
