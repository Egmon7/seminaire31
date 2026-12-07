import { fail, redirect } from '@sveltejs/kit';
import { randomUUID } from 'node:crypto';
import { requireAdmin, logAction, UUID_RE } from '#lib/server/admin.js';
import { allAnnouncements, createAnnouncement, endAnnouncement, deleteAnnouncement, TITLE_MAX, BODY_MAX } from '#lib/server/announcements.js';
import { upcomingEvents, pastEvents, insertEvent } from '#lib/server/events.js';
import { readEvent, savePoster } from '#lib/server/event-form.js';
import { removeImage } from '#lib/server/storage.js';
import { parseLocal, toLocalInput } from '#lib/server/kinshasa-time.js';
import { str } from '#lib/server/validation.js';
import { allow } from '#lib/server/rate-limit.js';

const cleanBody = (v) => (typeof v === 'string' ? v.slice(0, 3000) : '')
  .replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '').replace(/\n{3,}/g, '\n\n').trim();
const idOf = (fd) => { const id = fd.get('id'); return typeof id === 'string' && UUID_RE.test(id) ? id : null; };

export async function load({ locals }) {
  requireAdmin(locals);
  const [announcements, upcoming, past] = await Promise.all([allAnnouncements(), upcomingEvents(null), pastEvents(null)]);
  return {
    announcements, upcoming, past,
    defaultEnd: toLocalInput(Date.now() + 3 * 864e5),
    now: toLocalInput(Date.now()),
  };
}

export const actions = {
  annonce: async ({ request, locals }) => {
    const me = requireAdmin(locals);
    const fd = await request.formData();
    const values = { title: str(fd.get('titre')), body: cleanBody(fd.get('texte')), end: typeof fd.get('fin') === 'string' ? fd.get('fin') : '' };
    const errors = {};
    if (values.title.length < 3) errors.titre = 'Donne un titre à l’annonce.';
    else if (values.title.length > TITLE_MAX) errors.titre = `${TITLE_MAX} caractères maximum.`;
    if (values.body.length < 3) errors.texte = 'Écris le message.';
    else if (values.body.length > BODY_MAX) errors.texte = `${BODY_MAX} caractères maximum.`;
    const endsAt = parseLocal(values.end);
    if (!endsAt) errors.fin = 'Choisis une date de fin.';
    else if (endsAt <= new Date()) errors.fin = 'La date de fin doit être dans le futur.';
    else if (endsAt - Date.now() > 62 * 864e5) errors.fin = 'Deux mois maximum.';
    if (Object.keys(errors).length) return fail(400, { kind: 'annonce', values, errors });

    const a = await createAnnouncement({ title: values.title, body: values.body, endsAt, authorId: me.id });
    await logAction(me, 'annonce.creee', { type: 'annonce', id: a.id, label: values.title });
    return { ok: 'Annonce publiée en haut de la page Aujourd’hui.' };
  },

  terminer: async ({ request, locals }) => {
    const me = requireAdmin(locals);
    const id = idOf(await request.formData());
    const a = id && await endAnnouncement(id);
    if (!a) return fail(404, { message: 'Annonce introuvable ou déjà terminée.' });
    await logAction(me, 'annonce.terminee', { type: 'annonce', id: a.id, label: a.title });
    return { ok: 'Annonce retirée.' };
  },

  supprimer: async ({ request, locals }) => {
    const me = requireAdmin(locals);
    const id = idOf(await request.formData());
    const a = id && await deleteAnnouncement(id);
    if (!a) return fail(404, { message: 'Annonce introuvable.' });
    await logAction(me, 'annonce.supprimee', { type: 'annonce', id: a.id, label: a.title });
    return { ok: 'Annonce supprimée.' };
  },

  evenement: async ({ request, locals }) => {
    const me = requireAdmin(locals);
    if (!allow(`event:${me.id}`, 20, 60 * 60e3)) return fail(429, { kind: 'evenement', message: 'Trop d’événements créés en peu de temps.' });
    const { values, errors, ok, startsAt, file } = readEvent(await request.formData(), { isNew: true });
    if (!ok) return fail(400, { kind: 'evenement', values, errors });

    const id = randomUUID();
    let poster = {};
    if (file) {
      poster = await savePoster(file, id);
      if (poster.error) return fail(400, { kind: 'evenement', values, errors: { affiche: poster.error } });
    }
    try {
      await insertEvent({ id, title: values.title, place: values.place, description: values.description || null, startsAt, createdBy: me.id, ...poster });
    } catch (e) {
      await removeImage(poster.posterId);
      throw e;
    }
    await logAction(me, 'evenement.cree', { type: 'evenement', id, label: values.title });
    redirect(303, `/admin/activites/evenement/${id}?cree`);
  },
};
