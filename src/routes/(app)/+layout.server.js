import { redirect } from '@sveltejs/kit';
import { INTRO_COOKIE } from '#lib/server/auth.js';

export function load({ locals, url, cookies }) {
  if (!locals.user) redirect(303, `/connexion?suite=${encodeURIComponent(url.pathname)}`);
  const intro = cookies.get(INTRO_COOKIE) === '1';
  if (intro) cookies.delete(INTRO_COOKIE, { path: '/' });
  return { user: locals.user, intro };
}
