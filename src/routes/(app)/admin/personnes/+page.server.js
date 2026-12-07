import { requireAdmin, validDay } from '#lib/server/admin.js';
import { feed } from '#lib/server/posts.js';
import { todayFor } from '#lib/server/settings.js';
import { dayKey } from '#lib/day.js';

export async function load({ locals, url }) {
  requireAdmin(locals);
  const today = dayKey(todayFor(locals));
  const q = url.searchParams.get('jour');
  const day = validDay(q) && q <= today ? q : today;
  const { posts } = await feed(day, { limit: 1000, withSuspended: true });
  // Dans l'ordre d'arrivée : le premier à avoir envoyé sa photo en haut.
  const people = posts.filter((p) => p.kind === 'jour').reverse()
    .map(({ id, user, area, createdAt, caption, photos }) => ({ id, user, area, createdAt, caption, photos }));
  return { day, todayKey: today, people };
}
