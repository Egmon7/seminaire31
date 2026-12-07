import { error } from '@sveltejs/kit';
import { isSuperAdmin } from '#lib/roles.js';
import { logAction } from '#lib/server/admin.js';
import { exportMembers, exportParticipation } from '#lib/server/members.js';
import { todayFor } from '#lib/server/settings.js';

export async function GET({ locals, params }) {
  if (!isSuperAdmin(locals.user)) error(404, 'Page introuvable');
  const year = todayFor(locals).year;
  let csv;
  let name;
  if (params.type === 'membres') {
    csv = await exportMembers();
    name = `mela31-membres-${new Date().toISOString().slice(0, 10)}.csv`;
  } else if (params.type === 'participation') {
    csv = await exportParticipation(year);
    name = `mela31-participation-decembre-${year}.csv`;
  } else {
    error(404, 'Page introuvable');
  }
  await logAction(locals.user, `export.${params.type}`, { type: 'export' });
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${name}"`,
      'Cache-Control': 'no-store',
    },
  });
}
