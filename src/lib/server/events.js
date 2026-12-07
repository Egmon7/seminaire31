import { and, asc, desc, eq, gte, isNull, lt, sql } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import { events, eventAttendees, users } from '#lib/server/db/schema.js';

export const TITLE_MAX = 80;
export const PLACE_MAX = 120;
export const DESC_MAX = 1500;

// Un événement reste « à venir » jusqu'à 6 h après son début.
const ONGOING_MS = 6 * 36e5;
const cutoff = () => new Date(Date.now() - ONGOING_MS);

const going = sql`(select count(*) from ${eventAttendees} where ${eventAttendees.eventId} = ${events.id})`.mapWith(Number);

const base = (userId) => ({
  id: events.id, title: events.title, description: events.description, place: events.place, startsAt: events.startsAt,
  posterUrl: events.posterUrl, posterWidth: events.posterWidth, posterHeight: events.posterHeight,
  cancelledAt: events.cancelledAt, going,
  ...(userId ? { me: sql`exists(select 1 from ${eventAttendees} where ${eventAttendees.eventId} = ${events.id} and ${eventAttendees.userId} = ${userId})`.mapWith(Boolean) } : {}),
});

const out = (e) => e && { ...e, startsAt: new Date(e.startsAt).toISOString(), cancelledAt: e.cancelledAt ? new Date(e.cancelledAt).toISOString() : null };

export async function upcomingEvents(userId, { limit = 50, withCancelled = true } = {}) {
  const rows = await db.select(base(userId)).from(events)
    .where(and(gte(events.startsAt, cutoff()), withCancelled ? undefined : isNull(events.cancelledAt)))
    .orderBy(asc(events.startsAt)).limit(limit);
  return rows.map(out);
}

export async function pastEvents(userId, limit = 30) {
  const rows = await db.select(base(userId)).from(events).where(lt(events.startsAt, cutoff()))
    .orderBy(desc(events.startsAt)).limit(limit);
  return rows.map(out);
}

export const nextEvent = async (userId) => (await upcomingEvents(userId, { limit: 1, withCancelled: false }))[0] ?? null;

export async function getEvent(id, userId) {
  const [e] = await db.select({ ...base(userId), posterId: events.posterId }).from(events).where(eq(events.id, id)).limit(1);
  return e ? { ...out(e), past: new Date(e.startsAt) < cutoff() } : null;
}

export const attendees = (eventId) => db.select({
  id: users.id, prenom: users.prenom, nom: users.nom, pseudo: users.pseudo, avatarUrl: users.avatarUrl,
}).from(eventAttendees).innerJoin(users, eq(users.id, eventAttendees.userId))
  .where(and(eq(eventAttendees.eventId, eventId), isNull(users.suspendedAt)))
  .orderBy(asc(eventAttendees.createdAt)).limit(500);

export async function setAttendance(eventId, userId, yes) {
  if (yes) await db.insert(eventAttendees).values({ eventId, userId }).onConflictDoNothing();
  else await db.delete(eventAttendees).where(and(eq(eventAttendees.eventId, eventId), eq(eventAttendees.userId, userId)));
}

export const insertEvent = (values) => db.insert(events).values(values);

export const updateEvent = async (id, values) =>
  (await db.update(events).set(values).where(eq(events.id, id)).returning({ id: events.id }))[0] ?? null;

export const removeEvent = async (id) =>
  (await db.delete(events).where(eq(events.id, id)).returning({ id: events.id, title: events.title, posterId: events.posterId }))[0] ?? null;
