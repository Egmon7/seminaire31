import { error, fail, redirect } from '@sveltejs/kit';
import { requireAdmin, requireSuper, canManage, logAction, fullName, reasonOf, UUID_RE } from '#lib/server/admin.js';
import { memberForAdmin, suspendMember, reactivateMember, verifyMember, setRole, deleteMember } from '#lib/server/members.js';
import { getUser, createResetToken } from '#lib/server/auth.js';
import { sendConfirmation, devInfo } from '#lib/server/confirmation.js';
import { sendMail, resetMail, siteUrl } from '#lib/server/mail.js';
import { removeImage } from '#lib/server/storage.js';
import { allow } from '#lib/server/rate-limit.js';
import { ROLES } from '#lib/roles.js';

const roleOf = (u) => Object.keys(ROLES).find((k) => ROLES[k].id === u.roleId) ?? 'membre';

// Recharge la cible depuis la base et vérifie que l'auteur a le droit d'agir dessus.
async function target(locals, params) {
  const me = requireAdmin(locals);
  if (!UUID_RE.test(params.id)) error(404, 'Membre introuvable');
  const row = await getUser(params.id);
  if (!row) error(404, 'Membre introuvable');
  const t = { ...row, role: roleOf(row) };
  if (!canManage(me, t)) return { me, t, denied: fail(403, { message: 'Tu ne peux pas agir sur ce compte.' }) };
  return { me, t };
}

export async function load({ locals, params }) {
  const me = requireAdmin(locals);
  if (!UUID_RE.test(params.id)) error(404, 'Membre introuvable');
  const member = await memberForAdmin(params.id);
  if (!member) error(404, 'Membre introuvable');
  return { member, canManage: canManage(me, member), isSelf: me.id === member.id };
}

export const actions = {
  suspendre: async ({ request, locals, params }) => {
    const { me, t, denied } = await target(locals, params);
    if (denied) return denied;
    const reason = reasonOf((await request.formData()).get('raison'));
    if (reason.length < 3) return fail(400, { action: 'suspendre', message: 'Indique la raison de la suspension.' });
    if (!(await suspendMember(t.id, reason))) return fail(409, { message: 'Ce compte est déjà suspendu.' });
    await logAction(me, 'membre.suspendu', { type: 'membre', id: t.id, label: fullName(t), details: reason });
    return { ok: 'Compte suspendu. La personne a été déconnectée.' };
  },

  reactiver: async ({ locals, params }) => {
    const { me, t, denied } = await target(locals, params);
    if (denied) return denied;
    if (!(await reactivateMember(t.id))) return fail(409, { message: 'Ce compte n’est pas suspendu.' });
    await logAction(me, 'membre.reactive', { type: 'membre', id: t.id, label: fullName(t) });
    return { ok: 'Compte réactivé.' };
  },

  confirmer: async ({ locals, params }) => {
    const { me, t, denied } = await target(locals, params);
    if (denied) return denied;
    if (!(await verifyMember(t.id))) return fail(409, { message: 'L’e-mail est déjà confirmé.' });
    await logAction(me, 'membre.confirme', { type: 'membre', id: t.id, label: fullName(t) });
    return { ok: 'E-mail marqué comme confirmé.' };
  },

  renvoyer: async ({ locals, params, url }) => {
    const { me, t, denied } = await target(locals, params);
    if (denied) return denied;
    if (t.emailVerified) return fail(409, { message: 'L’e-mail est déjà confirmé.' });
    if (!allow(`admin-mail:${t.id}`, 3, 60 * 60e3)) return fail(429, { message: 'Déjà 3 e-mails envoyés à ce membre cette heure-ci.' });
    const info = await sendConfirmation(t, url);
    await logAction(me, 'membre.mail_confirmation', { type: 'membre', id: t.id, label: fullName(t) });
    return { ok: `E-mail de confirmation envoyé à ${t.email}.`, ...info };
  },

  reinitialiser: async ({ locals, params, url }) => {
    const { me, t, denied } = await target(locals, params);
    if (denied) return denied;
    if (!allow(`admin-mail:${t.id}`, 3, 60 * 60e3)) return fail(429, { message: 'Déjà 3 e-mails envoyés à ce membre cette heure-ci.' });
    const found = await createResetToken(t.email);
    if (!found) return fail(404, { message: 'Compte introuvable.' });
    const link = `${siteUrl(url)}/reinitialiser?token=${found.token}`;
    const sent = await sendMail({ to: t.email, name: fullName(t), ...resetMail({ prenom: t.prenom, link }) });
    await logAction(me, 'membre.mail_reinitialisation', { type: 'membre', id: t.id, label: fullName(t) });
    return { ok: `Lien de nouveau mot de passe envoyé à ${t.email}.`, ...devInfo(sent, link) };
  },

  role: async ({ request, locals, params }) => {
    requireSuper(locals);
    const { me, t, denied } = await target(locals, params);
    if (denied) return denied;
    const code = (await request.formData()).get('role');
    if (code !== 'membre' && code !== 'admin') return fail(400, { message: 'Rôle non valable.' });
    if (code === t.role) return fail(409, { message: 'Ce membre a déjà ce rôle.' });
    if (code === 'admin' && (!t.emailVerified || t.suspendedAt)) return fail(400, { message: 'Le compte doit être confirmé et actif pour devenir administrateur.' });
    if (!(await setRole(t.id, code))) return fail(409, { message: 'Le rôle n’a pas pu être changé.' });
    await logAction(me, code === 'admin' ? 'role.admin' : 'role.membre', { type: 'membre', id: t.id, label: fullName(t) });
    return { ok: code === 'admin' ? 'Ce membre est maintenant administrateur.' : 'Ce compte est redevenu membre.' };
  },

  supprimer: async ({ request, locals, params }) => {
    requireSuper(locals);
    const { me, t, denied } = await target(locals, params);
    if (denied) return denied;
    const fd = await request.formData();
    if (fd.get('confirmation') !== 'SUPPRIMER') return fail(400, { action: 'supprimer', message: 'Écris SUPPRIMER en majuscules pour confirmer.' });
    const ids = await deleteMember(t.id);
    if (!ids) return fail(404, { message: 'Compte introuvable.' });
    await Promise.allSettled(ids.map(removeImage));
    await logAction(me, 'membre.supprime', { type: 'membre', id: t.id, label: `${fullName(t)} (${t.email})`, details: reasonOf(fd.get('raison')) || null });
    redirect(303, '/admin/membres?supprime');
  },
};
