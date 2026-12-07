import { requireAdmin, validDay } from '#lib/server/admin.js';
import { feed } from '#lib/server/posts.js';
import { deletePostAction } from '#lib/server/moderation.js';
import { todayFor } from '#lib/server/settings.js';
import { dayKey } from '#lib/day.js';

export async function load({ locals, url }) {
  requireAdmin(locals);
  const today = dayKey(todayFor(locals));
  const q = url.searchParams.get('jour');
  const day = validDay(q) ? q : today;
  const { posts } = await feed(day, { limit: 300, withSuspended: true });
  return { day, todayKey: today, posts };
}

export const actions = { supprimer: deletePostAction };
