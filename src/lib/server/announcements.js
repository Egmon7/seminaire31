import { and, desc, eq, gt, lte } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import { announcements, users } from '#lib/server/db/schema.js';

export const TITLE_MAX = 80;
export const BODY_MAX = 600;

const iso = (d) => (d ? new Date(d).toISOString() : null);

export async function activeAnnouncements() {
  const now = new Date();
  const rows = await db.select({ id: announcements.id, title: announcements.title, body: announcements.body, startsAt: announcements.startsAt })
    .from(announcements).where(and(lte(announcements.startsAt, now), gt(announcements.endsAt, now)))
    .orderBy(desc(announcements.startsAt)).limit(3);
  return rows.map((a) => ({ ...a, startsAt: iso(a.startsAt) }));
}

export async function allAnnouncements() {
  const rows = await db.select({
    id: announcements.id, title: announcements.title, body: announcements.body,
    startsAt: announcements.startsAt, endsAt: announcements.endsAt, author: { prenom: users.prenom, nom: users.nom },
  }).from(announcements).leftJoin(users, eq(users.id, announcements.authorId))
    .orderBy(desc(announcements.createdAt)).limit(100);
  return rows.map((a) => ({ ...a, startsAt: iso(a.startsAt), endsAt: iso(a.endsAt) }));
}

export const createAnnouncement = async ({ title, body, endsAt, authorId }) =>
  (await db.insert(announcements).values({ title, body, endsAt, authorId }).returning({ id: announcements.id }))[0];

export const endAnnouncement = async (id) =>
  (await db.update(announcements).set({ endsAt: new Date() }).where(and(eq(announcements.id, id), gt(announcements.endsAt, new Date())))
    .returning({ id: announcements.id, title: announcements.title }))[0] ?? null;

export const deleteAnnouncement = async (id) =>
  (await db.delete(announcements).where(eq(announcements.id, id)).returning({ id: announcements.id, title: announcements.title }))[0] ?? null;
