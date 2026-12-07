import { ranking } from '#lib/server/posts.js';
import { todayFor } from '#lib/server/settings.js';

export async function load({ locals }) {
  return { members: await ranking(todayFor(locals).year) };
}
