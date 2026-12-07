import { error } from '@sveltejs/kit';
import { getMember } from '#lib/server/auth.js';
import { daysOf } from '#lib/server/posts.js';

export async function load({ params, locals, parent }) {
  const member = await getMember(params.id);
  if (!member) error(404, 'Membre introuvable');
  return { member, isMe: member.id === locals.user.id, days: await daysOf(member.id, (await parent()).today.year) };
}
