import { and, asc, count, desc, eq, gte, ilike, inArray, isNotNull, isNull, lte, or, sql } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import { users, roles, posts, photos, sessions, events, eventAttendees } from '#lib/server/db/schema.js';
import { ROLES } from '#lib/roles.js';

export const PAGE = 30;

const iso = (d) => (d ? new Date(d).toISOString() : null);
const postCount = sql`(select count(*) from ${posts} where ${posts.userId} = ${users.id})`.mapWith(Number);

const FILTERS = {
  tous: undefined,
  confirmes: and(eq(users.emailVerified, true), isNull(users.suspendedAt)),
  non_confirmes: eq(users.emailVerified, false),
  suspendus: isNotNull(users.suspendedAt),
  equipe: inArray(users.roleId, [ROLES.admin.id, ROLES.super_admin.id]),
};
export const FILTER_KEYS = Object.keys(FILTERS);

// Échappe % et _ pour que la recherche reste littérale.
const like = (q) => `%${q.replace(/[\\%_]/g, (c) => '\\' + c)}%`;

export async function listMembers({ q = '', filtre = 'tous', page = 1 } = {}) {
  const term = q ? like(q) : null;
  const where = and(
    FILTERS[filtre],
    term ? or(ilike(users.nom, term), ilike(users.prenom, term), ilike(users.email, term), ilike(users.telephone, term), ilike(users.pseudo, term),
      ilike(sql`${users.prenom} || ' ' || ${users.nom}`, term)) : undefined,
  );
  const [rows, [{ total }]] = await Promise.all([
    db.select({
      id: users.id, prenom: users.prenom, nom: users.nom, pseudo: users.pseudo, email: users.email, telephone: users.telephone,
      avatarUrl: users.avatarUrl, emailVerified: users.emailVerified, suspendedAt: users.suspendedAt, createdAt: users.createdAt,
      role: roles.code, posts: postCount,
    }).from(users).innerJoin(roles, eq(roles.id, users.roleId)).where(where)
      .orderBy(desc(users.createdAt), asc(users.id)).limit(PAGE).offset((page - 1) * PAGE),
    db.select({ total: count() }).from(users).where(where),
  ]);
  return {
    members: rows.map((m) => ({ ...m, createdAt: iso(m.createdAt), suspendedAt: iso(m.suspendedAt) })),
    total: Number(total),
    pages: Math.max(1, Math.ceil(Number(total) / PAGE)),
  };
}

export async function memberForAdmin(id) {
  const [m] = await db.select({
    id: users.id, prenom: users.prenom, nom: users.nom, pseudo: users.pseudo, bio: users.bio, email: users.email,
    telephone: users.telephone, avatarUrl: users.avatarUrl, emailVerified: users.emailVerified,
    suspendedAt: users.suspendedAt, suspendedReason: users.suspendedReason, createdAt: users.createdAt, role: roles.code,
  }).from(users).innerJoin(roles, eq(roles.id, users.roleId)).where(eq(users.id, id)).limit(1);
  if (!m) return null;
  const recent = await db.select({ id: posts.id, day: posts.day, kind: posts.kind, caption: posts.caption, createdAt: posts.createdAt,
    cover: sql`(select ${photos.url} from ${photos} where ${photos.postId} = ${posts.id} order by ${photos.position} limit 1)` })
    .from(posts).where(eq(posts.userId, id)).orderBy(desc(posts.day)).limit(31);
  return {
    ...m, createdAt: iso(m.createdAt), suspendedAt: iso(m.suspendedAt),
    posts: recent.map((p) => ({ ...p, createdAt: iso(p.createdAt) })),
  };
}

export async function suspendMember(id, reason) {
  return db.transaction(async (tx) => {
    const [u] = await tx.update(users).set({ suspendedAt: new Date(), suspendedReason: reason || null })
      .where(and(eq(users.id, id), isNull(users.suspendedAt))).returning({ id: users.id });
    if (u) await tx.delete(sessions).where(eq(sessions.userId, id));
    return !!u;
  });
}

export async function reactivateMember(id) {
  const rows = await db.update(users).set({ suspendedAt: null, suspendedReason: null })
    .where(and(eq(users.id, id), isNotNull(users.suspendedAt))).returning({ id: users.id });
  return rows.length > 0;
}

export async function verifyMember(id) {
  const rows = await db.update(users).set({ emailVerified: true })
    .where(and(eq(users.id, id), eq(users.emailVerified, false))).returning({ id: users.id });
  return rows.length > 0;
}

// Seuls membre <-> admin passent par ici ; le rôle super admin ne se donne pas depuis le site.
export async function setRole(id, code) {
  if (code !== 'membre' && code !== 'admin') return false;
  const rows = await db.update(users).set({ roleId: ROLES[code].id })
    .where(and(eq(users.id, id), inArray(users.roleId, [ROLES.membre.id, ROLES.admin.id]))).returning({ id: users.id });
  if (rows.length) await db.delete(sessions).where(eq(sessions.userId, id));
  return rows.length > 0;
}

// Supprime le compte et tout ce qui en dépend ; renvoie les images à retirer du stockage.
export async function deleteMember(id) {
  return db.transaction(async (tx) => {
    const [u] = await tx.select({ avatarId: users.avatarId, roleId: users.roleId }).from(users).where(eq(users.id, id)).limit(1);
    if (!u || u.roleId === ROLES.super_admin.id) return null;
    const pics = await tx.select({ storageId: photos.storageId }).from(photos)
      .innerJoin(posts, eq(posts.id, photos.postId)).where(eq(posts.userId, id));
    await tx.delete(users).where(eq(users.id, id));
    return [...pics.map((p) => p.storageId), u.avatarId].filter(Boolean);
  });
}

export async function dashboard(today) {
  const year = today.year;
  const dayKey = `${year}-${String(today.month).padStart(2, '0')}-${String(today.day).padStart(2, '0')}`;
  const [[m], [p], perDay, [ev]] = await Promise.all([
    db.select({
      total: count(),
      confirmes: sql`count(*) filter (where ${users.emailVerified} and ${users.suspendedAt} is null)`.mapWith(Number),
      attente: sql`count(*) filter (where not ${users.emailVerified})`.mapWith(Number),
      suspendus: sql`count(*) filter (where ${users.suspendedAt} is not null)`.mapWith(Number),
      nouveaux: sql`count(*) filter (where ${users.createdAt} > now() - interval '7 days')`.mapWith(Number),
    }).from(users),
    db.select({
      total: count(),
      aujourdhui: sql`count(*) filter (where ${posts.day} = ${dayKey} and ${posts.kind} = 'jour')`.mapWith(Number),
      photos: sql`(select count(*) from ${photos})`.mapWith(Number),
    }).from(posts),
    db.select({ day: posts.day, n: count() }).from(posts)
      .where(and(eq(posts.kind, 'jour'), gte(posts.day, `${year}-12-01`), lte(posts.day, `${year}-12-31`))).groupBy(posts.day),
    db.select({
      avenir: sql`count(*) filter (where ${events.startsAt} > now() and ${events.cancelledAt} is null)`.mapWith(Number),
      inscrits: sql`(select count(*) from ${eventAttendees} join ${events} e2 on e2.id = ${eventAttendees.eventId} where e2.starts_at > now())`.mapWith(Number),
    }).from(events),
  ]);
  const december = Array.from({ length: 31 }, (_, i) => {
    const row = perDay.find((r) => Number(r.day.slice(8, 10)) === i + 1);
    return { day: i + 1, n: row ? Number(row.n) : 0 };
  });
  return { members: { ...m, total: Number(m.total) }, posts: { ...p, total: Number(p.total) }, december, events: ev };
}

const csvCell = (v) => {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // pas de formule exécutée à l'ouverture dans Excel
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const toCsv = (header, rows) => '﻿' + [header, ...rows].map((r) => r.map(csvCell).join(';')).join('\r\n') + '\r\n';

export async function exportMembers() {
  const rows = await db.select({
    prenom: users.prenom, nom: users.nom, pseudo: users.pseudo, email: users.email, telephone: users.telephone,
    role: roles.nom, verified: users.emailVerified, suspended: users.suspendedAt, createdAt: users.createdAt, posts: postCount,
  }).from(users).innerJoin(roles, eq(roles.id, users.roleId)).orderBy(asc(users.nom), asc(users.prenom));
  return toCsv(
    ['Prénom', 'Nom', 'Pseudo', 'E-mail', 'Téléphone', 'Rôle', 'E-mail confirmé', 'Suspendu', 'Inscrit le', 'Photos du jour'],
    rows.map((r) => [r.prenom, r.nom, r.pseudo, r.email, r.telephone, r.role, r.verified ? 'oui' : 'non', r.suspended ? 'oui' : 'non',
      new Date(r.createdAt).toISOString().slice(0, 10), r.posts]),
  );
}

export async function exportParticipation(year) {
  const rows = await db.select({ id: users.id, prenom: users.prenom, nom: users.nom, pseudo: users.pseudo,
    days: sql`coalesce(array_agg(extract(day from ${posts.day})::int order by ${posts.day}) filter (where ${posts.id} is not null), '{}')` })
    .from(users)
    .leftJoin(posts, and(eq(posts.userId, users.id), eq(posts.kind, 'jour'), gte(posts.day, `${year}-12-01`), lte(posts.day, `${year}-12-31`)))
    .where(eq(users.emailVerified, true))
    .groupBy(users.id).orderBy(asc(users.nom), asc(users.prenom));
  const header = ['Prénom', 'Nom', 'Pseudo', 'Total', ...Array.from({ length: 31 }, (_, i) => String(i + 1))];
  return toCsv(header, rows.map((r) => {
    const set = new Set(r.days.map(Number));
    return [r.prenom, r.nom, r.pseudo, set.size, ...Array.from({ length: 31 }, (_, i) => (set.has(i + 1) ? 'x' : ''))];
  }));
}
