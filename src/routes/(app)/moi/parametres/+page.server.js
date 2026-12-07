import { redirect } from '@sveltejs/kit';

/** Ancienne URL : tout est désormais sur /moi. */
export function load({ url }) {
  const q = url.searchParams.toString();
  redirect(303, q ? `/moi?${q}` : '/moi');
}
