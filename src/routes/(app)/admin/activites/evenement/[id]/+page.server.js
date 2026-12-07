import { error, fail, redirect } from '@sveltejs/kit';
import { requireAdmin, logAction, UUID_RE } from '#lib/server/admin.js';
import { getEvent, attendees, updateEvent, removeEvent } from '#lib/server/events.js';
import { readEvent, savePoster } from '#lib/server/event-form.js';
import { removeImage } from '#lib/server/storage.js';
import { toLocalInput } from '#lib/server/kinshasa-time.js';

async function found(locals, params) {
  const me = requireAdmin(locals);
  if (!UUID_RE.test(params.id)) error(404, 'Événement introuvable');
  const event = await getEvent(params.id, null);
  if (!event) error(404, 'Événement introuvable');
  return { me, event };
}

export async function load({ locals, params, url }) {
  const { event } = await found(locals, params);
  return {
    event,
    values: { title: event.title, place: event.place, description: event.description ?? '', start: toLocalInput(event.startsAt) },
    attendees: await attendees(event.id),
    created: url.searchParams.has('cree'),
  };
}

export const actions = {
  enregistrer: async ({ request, locals, params }) => {
    const { me, event } = await found(locals, params);
    const fd = await request.formData();
    const { values, errors, ok, startsAt, file } = readEvent(fd, { isNew: false });
    if (!ok) return fail(400, { values, errors });

    const changes = { title: values.title, place: values.place, description: values.description || null, startsAt };
    if (file) {
      const poster = await savePoster(file, event.id);
      if (poster.error) return fail(400, { values, errors: { affiche: poster.error } });
      Object.assign(changes, poster);
    } else if (fd.get('retirer_affiche') === 'on') {
      Object.assign(changes, { posterUrl: null, posterId: null, posterWidth: null, posterHeight: null });
    }
    await updateEvent(event.id, changes);
    if ('posterId' in changes && event.posterId && event.posterId !== changes.posterId) await removeImage(event.posterId);
    await logAction(me, 'evenement.modifie', { type: 'evenement', id: event.id, label: values.title });
    return { ok: 'Événement enregistré.' };
  },

  annuler: async ({ locals, params }) => {
    const { me, event } = await found(locals, params);
    if (event.cancelledAt) return fail(409, { message: 'Déjà annulé.' });
    await updateEvent(event.id, { cancelledAt: new Date() });
    await logAction(me, 'evenement.annule', { type: 'evenement', id: event.id, label: event.title });
    return { ok: 'Événement annulé. Les membres le voient barré.' };
  },

  retablir: async ({ locals, params }) => {
    const { me, event } = await found(locals, params);
    if (!event.cancelledAt) return fail(409, { message: 'Cet événement n’est pas annulé.' });
    await updateEvent(event.id, { cancelledAt: null });
    await logAction(me, 'evenement.retabli', { type: 'evenement', id: event.id, label: event.title });
    return { ok: 'Événement rétabli.' };
  },

  supprimer: async ({ request, locals, params }) => {
    const { me, event } = await found(locals, params);
    if ((await request.formData()).get('confirmation') !== 'SUPPRIMER') return fail(400, { message: 'Écris SUPPRIMER en majuscules pour confirmer.' });
    const gone = await removeEvent(event.id);
    if (gone?.posterId) await removeImage(gone.posterId);
    await logAction(me, 'evenement.supprime', { type: 'evenement', id: event.id, label: event.title });
    redirect(303, '/admin/activites?voir=evenements');
  },
};
