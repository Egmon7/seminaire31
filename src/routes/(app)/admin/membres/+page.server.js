import { requireAdmin } from '#lib/server/admin.js';
import { listMembers, FILTER_KEYS } from '#lib/server/members.js';
import { str } from '#lib/server/validation.js';

export async function load({ locals, url }) {
  requireAdmin(locals);
  const q = str(url.searchParams.get('q')).slice(0, 80);
  const f = url.searchParams.get('filtre');
  const filtre = FILTER_KEYS.includes(f) ? f : 'tous';
  const p = Number(url.searchParams.get('page'));
  const page = Number.isInteger(p) && p > 0 && p < 10000 ? p : 1;
  return { q, filtre, page, ...(await listMembers({ q, filtre, page })) };
}
