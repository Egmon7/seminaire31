import { requireAdmin } from '#lib/server/admin.js';
import { openReportsCount } from '#lib/server/posts.js';
import { isSuperAdmin } from '#lib/roles.js';

export async function load({ locals }) {
  const me = requireAdmin(locals);
  return { isSuper: isSuperAdmin(me), openReports: await openReportsCount() };
}
