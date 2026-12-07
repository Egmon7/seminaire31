import { requireAdmin } from '#lib/server/admin.js';
import { dashboard } from '#lib/server/members.js';
import { todayFor } from '#lib/server/settings.js';

export async function load({ locals }) {
  requireAdmin(locals);
  return { stats: await dashboard(todayFor(locals)) };
}
