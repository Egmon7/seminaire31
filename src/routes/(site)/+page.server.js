import { homeStats } from '#lib/server/posts.js';
import { todayFor } from '#lib/server/settings.js';

export async function load({ locals }) {
  const today = todayFor(locals);
  // Avant décembre, il n'y a rien à montrer : les sections restent masquées.
  if (today.month !== 12) return { home: null };
  try {
    return { home: await homeStats(today) };
  } catch (e) {
    // L'accueil doit s'afficher même si la base répond mal : on cache juste les chiffres.
    console.error('[accueil] chiffres indisponibles', e);
    return { home: null };
  }
}
