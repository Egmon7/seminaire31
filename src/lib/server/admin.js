import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.js';
import { adminLogs } from '#lib/server/db/schema.js';
import { isAdmin, isSuperAdmin } from '#lib/roles.js';

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Un non-admin ne doit même pas savoir que la page existe : 404.
export function requireAdmin(locals) {
  if (!isAdmin(locals.user)) error(404, 'Page introuvable');
  return locals.user;
}

export function requireSuper(locals) {
  if (!isSuperAdmin(locals.user)) error(404, 'Page introuvable');
  return locals.user;
}

// Un admin agit seulement sur les membres ; le super admin sur les membres et les admins.
// Personne n'agit sur un super admin depuis le site (ni sur soi-même).
export function canManage(actor, target) {
  if (!actor || !target || actor.id === target.id) return false;
  if (target.role === 'super_admin') return false;
  if (isSuperAdmin(actor)) return true;
  return isAdmin(actor) && target.role === 'membre';
}

export const fullName = (u) => `${u.prenom} ${u.nom}`.trim();

export async function logAction(actor, action, { type = null, id = null, label = null, details = null } = {}) {
  try {
    await db.insert(adminLogs).values({
      actorId: actor.id, actorName: fullName(actor), action,
      targetType: type, targetId: id, targetLabel: label, details: details?.slice(0, 500) ?? null,
    });
  } catch (e) {
    console.error('[journal]', e.message);
  }
}

export const reasonOf = (v, max = 300) => (typeof v === 'string' ? v.slice(0, max).trim().replace(/\s+/g, ' ') : '');

// Jour au format AAAA-MM-JJ, et qui existe vraiment (pas de 2026-02-31).
export const validDay = (v) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v ?? '')) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
};
