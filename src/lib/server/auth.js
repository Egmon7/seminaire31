import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { and, eq, gt, lt, ne, sql } from 'drizzle-orm';
import { db } from './db/index.js';
import { users, sessions, tokens, roles } from './db/schema.js';

const scryptAsync = promisify(scrypt);

export const SESSION_COOKIE = 'mela_session';
export const INTRO_COOKIE = 'mela_intro';
// Déconnexion automatique après SESSION_IDLE_DAYS sans aucune visite ; chaque visite prolonge la session.
const SESSION_IDLE_DAYS = 3;
const IDLE_MS = SESSION_IDLE_DAYS * 864e5;
const SESSION_COOKIE_OPTS = { path: '/', httpOnly: true, sameSite: 'lax', maxAge: SESSION_IDLE_DAYS * 86400 };
const RESET_MINUTES = 60;
const VERIFY_HOURS = 48;

const sha256 = (s) => createHash('sha256').update(s).digest('hex');
const newToken = () => randomBytes(32).toString('base64url');
const later = (ms) => new Date(Date.now() + ms);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function hashPassword(pw) {
  const salt = randomBytes(16).toString('hex');
  const key = await scryptAsync(pw, salt, 64);
  return `${salt}:${key.toString('hex')}`;
}
async function verifyPassword(pw, stored) {
  const [salt, hex] = stored.split(':');
  const key = await scryptAsync(pw, salt, 64);
  return timingSafeEqual(key, Buffer.from(hex, 'hex'));
}

const one = async (q) => (await q)[0] ?? null;
const byEmail = (email) => one(db.select().from(users).where(eq(users.email, email)).limit(1));
const byPhone = (tel) => one(db.select().from(users).where(eq(users.telephone, tel)).limit(1));
export const getUser = (id) => (UUID_RE.test(id ?? '') ? one(db.select().from(users).where(eq(users.id, id)).limit(1)) : null);

const DUPLICATE = {
  users_email_unique: { field: 'email', error: 'Un compte existe déjà avec cette adresse e-mail.' },
  users_telephone_unique: { field: 'telephone', error: 'Un compte existe déjà avec ce numéro.' },
  users_pseudo_unique: { field: 'pseudo', error: 'Ce pseudonyme est déjà pris.' },
};
const duplicate = (e) => (e?.code === '23505' || e?.cause?.code === '23505')
  ? DUPLICATE[e.constraint_name ?? e.cause?.constraint_name] ?? { error: 'Cette information est déjà utilisée.' }
  : null;

export const publicUser = (u) => ({
  id: u.id, prenom: u.prenom, nom: u.nom, pseudo: u.pseudo, role: u.role ?? 'membre',
  avatarUrl: u.avatarUrl, emailVerified: u.emailVerified, createdAt: u.createdAt.toISOString(),
});

export async function createUser({ nom, prenom, telephone, email, password }) {
  if (await byEmail(email)) return DUPLICATE.users_email_unique;
  if (await byPhone(telephone)) return DUPLICATE.users_telephone_unique;
  try {
    const [user] = await db.insert(users)
      .values({ nom, prenom, telephone, email, passwordHash: await hashPassword(password) })
      .returning();
    return { user };
  } catch (e) {
    const dup = duplicate(e);
    if (dup) return dup;
    throw e;
  }
}

export async function checkCredentials({ email, telephone, password }) {
  const user = email ? await byEmail(email) : telephone ? await byPhone(telephone) : null;
  if (!user) {
    await hashPassword(password);
    return null;
  }
  return (await verifyPassword(password, user.passwordHash)) ? user : null;
}

export async function getMember(id) {
  const u = await getUser(id);
  if (!u || !u.emailVerified || u.suspendedAt) return null;
  return { id: u.id, prenom: u.prenom, nom: u.nom, pseudo: u.pseudo, bio: u.bio, avatarUrl: u.avatarUrl, createdAt: u.createdAt.toISOString() };
}

export async function updateProfile(id, { nom, prenom, telephone, pseudo, bio }) {
  try {
    const [user] = await db.update(users).set({ nom, prenom, telephone, pseudo: pseudo || null, bio: bio || null })
      .where(eq(users.id, id)).returning();
    return user ? { user } : { error: 'Compte introuvable.' };
  } catch (e) {
    const dup = duplicate(e);
    if (dup) return dup;
    throw e;
  }
}

export async function setAvatar(id, avatarUrl, avatarId) {
  await db.update(users).set({ avatarUrl, avatarId }).where(eq(users.id, id));
}

export async function changePassword(id, current, next, keepToken) {
  const user = await getUser(id);
  if (!user || !(await verifyPassword(current, user.passwordHash))) return false;
  await db.update(users).set({ passwordHash: await hashPassword(next) }).where(eq(users.id, id));
  await db.delete(sessions).where(and(eq(sessions.userId, id), ne(sessions.id, sha256(keepToken ?? ''))));
  return true;
}

export async function startSession(cookies, userId) {
  const token = newToken();
  await db.insert(sessions).values({ id: sha256(token), userId, expiresAt: later(IDLE_MS) });
  cookies.set(SESSION_COOKIE, token, SESSION_COOKIE_OPTS);
}

// Lit la session du cookie. Session finie, inconnue, compte suspendu : le cookie est effacé
// et la personne revoit le site comme un visiteur. Sinon la session est prolongée (au plus une fois par heure).
export async function readSession(cookies) {
  const token = cookies.get(SESSION_COOKIE);
  if (!token) return null;
  const user = await getSessionUser(token);
  if (!user) {
    cookies.delete(SESSION_COOKIE, { path: '/' });
    return null;
  }
  const left = user.sessionExpiresAt.getTime() - Date.now();
  if (left < IDLE_MS - 36e5 || left > IDLE_MS + 36e5) {
    await db.update(sessions).set({ expiresAt: later(IDLE_MS) }).where(eq(sessions.id, sha256(token)));
    cookies.set(SESSION_COOKIE, token, SESSION_COOKIE_OPTS);
  }
  return user;
}

async function getSessionUser(token) {
  if (!token || token.length > 100) return null;
  const row = await one(
    db.select({ user: users, role: roles.code, expiresAt: sessions.expiresAt })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .innerJoin(roles, eq(roles.id, users.roleId))
      .where(eq(sessions.id, sha256(token))).limit(1),
  );
  if (!row) return null;
  if (row.expiresAt < new Date()) {
    await db.delete(sessions).where(eq(sessions.id, sha256(token)));
    return null;
  }
  if (!row.user.emailVerified || row.user.suspendedAt) return null;
  return { ...row.user, role: row.role, sessionExpiresAt: new Date(row.expiresAt) };
}

export async function endSession(cookies) {
  const token = cookies.get(SESSION_COOKIE);
  if (token) await db.delete(sessions).where(eq(sessions.id, sha256(token)));
  cookies.delete(SESSION_COOKIE, { path: '/' });
}

async function issueToken(userId, kind, ttlMs, newEmail = null) {
  await db.delete(tokens).where(and(eq(tokens.userId, userId), eq(tokens.kind, kind)));
  const token = newToken();
  await db.insert(tokens).values({ id: sha256(token), userId, kind, newEmail, expiresAt: later(ttlMs) });
  return token;
}
const findToken = (token, kind) => one(
  db.select().from(tokens)
    .where(and(eq(tokens.id, sha256(token || '')), eq(tokens.kind, kind), gt(tokens.expiresAt, new Date()))).limit(1),
);

export async function unverifiedUser(email) {
  const user = await byEmail(email);
  return user && !user.emailVerified ? user : null;
}

export const createEmailToken = (userId) => issueToken(userId, 'verify', VERIFY_HOURS * 36e5);

export async function createResetToken(email) {
  const user = await byEmail(email);
  if (!user) return null;
  return { token: await issueToken(user.id, 'reset', RESET_MINUTES * 6e4), user };
}

export async function requestEmailChange(id, newEmail, password) {
  const user = await getUser(id);
  if (!user || !(await verifyPassword(password, user.passwordHash))) return { field: 'current', error: 'Mot de passe incorrect.' };
  if (newEmail === user.email) return { field: 'email', error: "C'est déjà ton adresse actuelle." };
  if (await byEmail(newEmail)) return DUPLICATE.users_email_unique;
  return { user, token: await issueToken(id, 'email', VERIFY_HOURS * 36e5, newEmail) };
}

export async function confirmEmail(token) {
  const verify = await findToken(token, 'verify');
  if (verify) {
    const [user] = await db.update(users).set({ emailVerified: true }).where(eq(users.id, verify.userId)).returning();
    return user ? { kind: 'verify', user } : null;
  }
  const change = await findToken(token, 'email');
  if (change) {
    const before = await getUser(change.userId);
    if (!before) return null;
    try {
      const [user] = await db.update(users).set({ email: change.newEmail, emailVerified: true }).where(eq(users.id, change.userId)).returning();
      await db.delete(tokens).where(eq(tokens.id, change.id));
      return { kind: 'email', user, oldEmail: before.email };
    } catch (e) {
      if (duplicate(e)) return { kind: 'email', taken: true };
      throw e;
    }
  }
  return null;
}

export async function checkResetToken(token) {
  return !!(await findToken(token, 'reset'));
}

export async function resetPassword(token, password) {
  const r = await findToken(token, 'reset');
  if (!r) return false;
  await db.update(users).set({ passwordHash: await hashPassword(password), emailVerified: true }).where(eq(users.id, r.userId));
  await db.delete(tokens).where(eq(tokens.id, r.id));
  await db.delete(sessions).where(eq(sessions.userId, r.userId));
  return true;
}

export async function purgeExpired() {
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db.delete(tokens).where(lt(tokens.expiresAt, new Date()));
}

export const pseudoTaken = async (pseudo, exceptId) =>
  !!(await one(db.select({ id: users.id }).from(users)
    .where(and(sql`lower(${users.pseudo}) = ${pseudo.toLowerCase()}`, ne(users.id, exceptId))).limit(1)));
