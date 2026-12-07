import { daysOf } from '#lib/server/posts.js';

export async function load({ locals, parent }) {
  return { myDays: await daysOf(locals.user.id, (await parent()).today.year) };
}
