import { error, json } from '@sveltejs/kit';
import { dayKey } from '#lib/day.js';
import { feed } from '#lib/server/posts.js';
import { todayFor } from '#lib/server/settings.js';

export async function GET({ locals, url }) {
  if (!locals.user) error(401);
  const day = url.searchParams.get('jour');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day ?? '') || day !== dayKey(todayFor(locals))) return json({ posts: [], next: null });
  return json(await feed(day, { after: url.searchParams.get('apres') }));
}
