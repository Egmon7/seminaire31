import { and, asc, count, desc, eq, gte, inArray, isNull, lte, sql } from 'drizzle-orm';
import { union } from 'drizzle-orm/pg-core';
import { db } from '#lib/server/db/index.js';
import { posts, photos, users, reports, declaredDays } from '#lib/server/db/schema.js';
import { PAGE_SIZE, REPORT_REASONS } from '#lib/posts.js';

export async function postOfDay(userId, day) {
  const [row] = await db.select({ id: posts.id }).from(posts)
    .where(and(eq(posts.userId, userId), eq(posts.day, day), eq(posts.kind, 'jour'))).limit(1);
  return row?.id ?? null;
}

// Une seule par jour : l'index unique de la base refuse la deuxième, même envoyée en même temps.
export async function insertPost({ id, userId, day, caption, area, images }) {
  try {
    await db.transaction(async (tx) => {
      await tx.insert(posts).values({ id, userId, day, kind: 'jour', caption: caption || null, area: area || null });
      await tx.insert(photos).values(images.map((img, i) => ({
        postId: id, position: i, url: img.url, storageId: img.id, width: img.width, height: img.height,
      })));
    });
    return { ok: true };
  } catch (e) {
    if (e.code === '23505' || e.cause?.code === '23505') return { taken: true };
    throw e;
  }
}

const cursorOf = (p) => `${new Date(p.createdAt).toISOString()}_${p.id}`;

function parseCursor(v) {
  const m = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)_([0-9a-f-]{36})$/.exec(v ?? '');
  return m && !Number.isNaN(Date.parse(m[1])) ? { at: m[1], id: m[2] } : null;
}

export async function feed(day, { after = null, limit = PAGE_SIZE, withSuspended = false } = {}) {
  const c = parseCursor(after);
  const rows = await db.select({
    id: posts.id, kind: posts.kind, caption: posts.caption, area: posts.area, createdAt: posts.createdAt,
    user: { id: users.id, nom: users.nom, prenom: users.prenom, pseudo: users.pseudo, avatarUrl: users.avatarUrl },
  }).from(posts).innerJoin(users, eq(users.id, posts.userId))
    .where(and(
      eq(posts.day, day),
      withSuspended ? undefined : isNull(users.suspendedAt),
      c ? sql`(${posts.createdAt}, ${posts.id}) < (${c.at}::timestamptz, ${c.id}::uuid)` : undefined,
    ))
    .orderBy(desc(posts.createdAt), desc(posts.id))
    .limit(limit + 1);

  const page = rows.slice(0, limit);
  const pics = page.length
    ? await db.select({ postId: photos.postId, url: photos.url, width: photos.width, height: photos.height })
      .from(photos).where(inArray(photos.postId, page.map((p) => p.id))).orderBy(asc(photos.position))
    : [];

  return {
    posts: page.map((p) => ({
      ...p,
      createdAt: new Date(p.createdAt).toISOString(),
      photos: pics.filter((x) => x.postId === p.id).map(({ postId, ...x }) => x),
    })),
    next: rows.length > limit ? cursorOf(page.at(-1)) : null,
  };
}

export async function deletePost(id, userId) {
  return db.transaction(async (tx) => {
    const pics = await tx.select({ storageId: photos.storageId }).from(photos)
      .innerJoin(posts, eq(posts.id, photos.postId))
      .where(and(eq(posts.id, id), eq(posts.userId, userId)));
    const [post] = await tx.delete(posts).where(and(eq(posts.id, id), eq(posts.userId, userId))).returning({ id: posts.id });
    return post ? pics.map((p) => p.storageId) : null;
  });
}

// Suppression par un admin : renvoie l'auteur et les photos à retirer du stockage.
export async function removePostAsAdmin(id) {
  return db.transaction(async (tx) => {
    const [post] = await tx.select({ id: posts.id, day: posts.day, userId: posts.userId, prenom: users.prenom, nom: users.nom })
      .from(posts).innerJoin(users, eq(users.id, posts.userId)).where(eq(posts.id, id)).limit(1);
    if (!post) return null;
    const pics = await tx.select({ storageId: photos.storageId }).from(photos).where(eq(photos.postId, id));
    await tx.delete(posts).where(eq(posts.id, id));
    return { post, storageIds: pics.map((p) => p.storageId) };
  });
}

export async function reportPost({ postId, reporterId, reason, note }) {
  if (!Object.hasOwn(REPORT_REASONS, reason)) return { error: 'Choisis une raison.' };
  const [post] = await db.select({ userId: posts.userId }).from(posts).where(eq(posts.id, postId)).limit(1);
  if (!post) return { error: 'Publication introuvable.', status: 404 };
  if (post.userId === reporterId) return { error: 'Tu ne peux pas signaler ta propre publication.' };
  const rows = await db.insert(reports).values({ postId, reporterId, reason, note: note || null })
    .onConflictDoNothing().returning({ id: reports.id });
  return { ok: true, already: rows.length === 0 };
}

export async function reportsFor(status = 'ouvert') {
  const rows = await db.select({
    postId: reports.postId,
    total: count(),
    reasons: sql`array_agg(${reports.reason})`,
    notes: sql`array_remove(array_agg(${reports.note}), null)`,
    first: sql`min(${reports.createdAt})`,
  }).from(reports).where(eq(reports.status, status))
    .groupBy(reports.postId).orderBy(desc(count()), sql`min(${reports.createdAt})`).limit(100);
  if (!rows.length) return [];

  const ids = rows.map((r) => r.postId);
  const meta = await db.select({
    id: posts.id, caption: posts.caption, area: posts.area, day: posts.day, createdAt: posts.createdAt,
    user: { id: users.id, nom: users.nom, prenom: users.prenom, pseudo: users.pseudo, avatarUrl: users.avatarUrl },
  }).from(posts).innerJoin(users, eq(users.id, posts.userId)).where(inArray(posts.id, ids));
  const pics = await db.select({ postId: photos.postId, url: photos.url, width: photos.width, height: photos.height })
    .from(photos).where(inArray(photos.postId, ids)).orderBy(asc(photos.position));

  return rows.map((r) => {
    const p = meta.find((m) => m.id === r.postId);
    return p && {
      ...p,
      createdAt: new Date(p.createdAt).toISOString(),
      photos: pics.filter((x) => x.postId === p.id).map(({ postId, ...x }) => x),
      reports: { total: Number(r.total), reasons: r.reasons, notes: r.notes },
    };
  }).filter(Boolean);
}

export async function closeReports(postId, adminId) {
  const rows = await db.update(reports).set({ status: 'classe', handledBy: adminId, handledAt: new Date() })
    .where(and(eq(reports.postId, postId), eq(reports.status, 'ouvert'))).returning({ id: reports.id });
  return rows.length;
}

export const openReportsCount = async () =>
  Number((await db.select({ n: sql`count(distinct ${reports.postId})` }).from(reports).where(eq(reports.status, 'ouvert')))[0].n);

// Jours de décembre comptés : photos du jour envoyées sur le site + jours déclarés dans le formulaire d'avant.
// `union` (et pas `union all`) : un jour présent des deux côtés ne compte qu'une fois.
export function decemberDays(year, userId) {
  const from = `${year}-12-01`, to = `${year}-12-31`;
  const mine = (col) => (userId ? eq(col, userId) : undefined);
  return union(
    db.select({ userId: posts.userId, day: posts.day }).from(posts)
      .where(and(eq(posts.kind, 'jour'), gte(posts.day, from), lte(posts.day, to), mine(posts.userId))),
    db.select({ userId: declaredDays.userId, day: declaredDays.day }).from(declaredDays)
      .where(and(gte(declaredDays.day, from), lte(declaredDays.day, to), mine(declaredDays.userId))),
  );
}

export async function daysOf(userId, year) {
  const rows = await decemberDays(year, userId);
  return rows.map((r) => Number(r.day.slice(8, 10))).sort((a, b) => a - b);
}

// Classement de décembre : chaque membre avec ses jours (photos du jour + formulaire).
// Seulement les comptes confirmés et non suspendus qui ont au moins une case.
export async function ranking(year) {
  const d = decemberDays(year).as('d');
  const rows = await db.select({
    id: users.id, prenom: users.prenom, nom: users.nom, pseudo: users.pseudo, avatarUrl: users.avatarUrl,
    days: sql`array_agg(distinct extract(day from ${d.day}::date)::int order by extract(day from ${d.day}::date)::int)`,
  }).from(d).innerJoin(users, eq(users.id, d.userId))
    .where(and(eq(users.emailVerified, true), isNull(users.suspendedAt)))
    .groupBy(users.id);
  return rows.map((r) => ({ ...r, days: (r.days ?? []).map(Number) }));
}

// Chiffres publics de l'accueil (visiteurs non connectés) : prénom + initiale seulement, aucun lien vers les profils.
// Gardés une minute en mémoire : la page d'accueil est la plus vue et ces chiffres bougent peu.
let homeCache = { key: '', at: 0, value: null };
export async function homeStats(today) {
  const key = `${today.year}-${today.month}-${today.day}`;
  if (homeCache.key === key && Date.now() - homeCache.at < 60_000) return homeCache.value;

  const from = `${today.year}-12-01`, to = `${today.year}-12-31`;
  const [members, [m], [p]] = await Promise.all([
    ranking(today.year),
    db.select({ n: count() }).from(users).where(and(eq(users.emailVerified, true), isNull(users.suspendedAt))),
    db.select({ n: count() }).from(photos).innerJoin(posts, eq(posts.id, photos.postId))
      .where(and(eq(posts.kind, 'jour'), gte(posts.day, from), lte(posts.day, to))),
  ]);

  const upTo = today.month === 12 ? today.day : 31;
  const perDay = Array.from({ length: 31 }, () => 0);
  for (const r of members) for (const d of r.days) if (d <= upTo) perDay[d - 1]++;
  const week = [];
  const wd = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', timeZone: 'UTC' });
  for (let d = Math.max(1, upTo - 6); d <= upTo; d++) {
    const label = wd.format(new Date(Date.UTC(today.year, 11, d, 12))).replace('.', '');
    week.push({ day: d, label: `${label.charAt(0).toUpperCase()}${label.slice(1)}`, n: perDay[d - 1] });
  }

  const top = members
    .map((r) => ({ name: `${r.prenom} ${(r.nom || '').trim().charAt(0).toUpperCase()}.`, days: r.days.filter((d) => d <= upTo).length, sort: `${r.prenom} ${r.nom}` }))
    .filter((r) => r.days > 0)
    .sort((a, b) => b.days - a.days || a.sort.localeCompare(b.sort, 'fr'))
    .slice(0, 5)
    .map(({ name, days }) => ({ name, days }));

  const value = {
    stats: [
      { label: 'Membres inscrits', value: Number(m.n) },
      { label: 'Participations enregistrées', value: perDay.reduce((a, b) => a + b, 0) },
      { label: 'Photos partagées', value: Number(p.n) },
      { label: "Participants aujourd'hui", value: today.month === 12 ? perDay[today.day - 1] : 0 },
    ],
    top, week,
  };
  homeCache = { key, at: Date.now(), value };
  return value;
}
