import { desc, lt } from 'drizzle-orm';
import { requireSuper } from '#lib/server/admin.js';
import { db } from '#lib/server/db/index.js';
import { adminLogs } from '#lib/server/db/schema.js';

const LIMIT = 100;

export async function load({ locals, url }) {
  requireSuper(locals);
  const before = Date.parse(url.searchParams.get('avant') ?? '');
  const rows = await db.select().from(adminLogs)
    .where(Number.isNaN(before) ? undefined : lt(adminLogs.createdAt, new Date(before)))
    .orderBy(desc(adminLogs.createdAt)).limit(LIMIT + 1);
  const page = rows.slice(0, LIMIT).map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
  return { logs: page, more: rows.length > LIMIT ? page.at(-1).createdAt : null };
}
