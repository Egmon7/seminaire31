import { db } from '#lib/server/db/index.js';
import { settings } from '#lib/server/db/schema.js';
import { sql } from 'drizzle-orm';
import { kinshasaToday } from '#lib/day.js';

export const SETTINGS = {
  inscriptions: { label: 'Inscriptions', values: { ouvertes: 'Ouvertes', fermees: 'Fermées' }, default: 'ouvertes' },
  decembre: { label: 'Publier une photo', values: { non: 'Tous les jours de l’année', oui: 'En décembre seulement' }, default: 'non' },
  debut: { label: 'Début de la journée', values: { 0: 'Minuit (0 h → 0 h)', 6: '6 h du matin (6 h → 6 h)' }, default: '0' },
};

const TTL = 30e3;
let cache = null;
let loadedAt = 0;

const defaults = () => Object.fromEntries(Object.entries(SETTINGS).map(([k, s]) => [k, s.default]));

export async function getSettings() {
  if (cache && Date.now() - loadedAt < TTL) return cache;
  const rows = await db.select({ key: settings.key, value: settings.value }).from(settings);
  const out = defaults();
  for (const r of rows) if (SETTINGS[r.key] && r.value in SETTINGS[r.key].values) out[r.key] = r.value;
  cache = out;
  loadedAt = Date.now();
  return out;
}

export const isValidSetting = (key, value) => Object.hasOwn(SETTINGS, key) && typeof value === 'string' && Object.hasOwn(SETTINGS[key].values, value);

export async function setSetting(key, value, userId) {
  if (!isValidSetting(key, value)) return false;
  await db.insert(settings).values({ key, value, updatedBy: userId })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedBy: userId, updatedAt: sql`now()` } });
  cache = null;
  return true;
}

export const dayStart = (s) => Number(s?.debut ?? 0);
export const todayFor = (locals) => kinshasaToday(new Date(), dayStart(locals.settings));
