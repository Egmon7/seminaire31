import { fail } from '@sveltejs/kit';
import { dayKey } from '#lib/day.js';
import { feed, daysOf, postOfDay, deletePost, reportPost } from '#lib/server/posts.js';
import { removeImage } from '#lib/server/storage.js';
import { todayFor } from '#lib/server/settings.js';
import { activeAnnouncements } from '#lib/server/announcements.js';
import { nextEvent } from '#lib/server/events.js';
import { allow } from '#lib/server/rate-limit.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOTE_MAX = 300;

export async function load({ locals, url }) {
  const today = todayFor(locals);
  const [myDays, todayPost, first, announcements, event] = await Promise.all([
    daysOf(locals.user.id, today.year), postOfDay(locals.user.id, dayKey(today)), feed(dayKey(today)), activeAnnouncements(), nextEvent(locals.user.id),
  ]);
  return {
    // Un jour déclaré dans le formulaire compte dans myDays, mais n'empêche pas d'envoyer la photo du jour.
    myDays, postedToday: !!todayPost, day: dayKey(today), feed: first, announcements, event,
    justPosted: url.searchParams.has('publie'),
  };
}

export const actions = {
  supprimer: async ({ request, locals }) => {
    const id = (await request.formData()).get('id');
    if (typeof id !== 'string' || !UUID_RE.test(id)) return fail(400, { error: 'Publication introuvable.' });
    const ids = await deletePost(id, locals.user.id);
    if (!ids) return fail(404, { error: 'Publication introuvable.' });
    await Promise.all(ids.map(removeImage));
    return { deleted: true };
  },

  signaler: async ({ request, locals }) => {
    const fd = await request.formData();
    const id = fd.get('id');
    if (typeof id !== 'string' || !UUID_RE.test(id)) return fail(400, { reportError: 'Publication introuvable.' });
    if (!allow(`report:${locals.user.id}`, 20, 60 * 60e3)) return fail(429, { reportError: 'Trop de signalements en peu de temps.' });
    const reason = fd.get('raison');
    const note = typeof fd.get('note') === 'string' ? fd.get('note').slice(0, NOTE_MAX).trim().replace(/\s+/g, ' ') : '';
    const res = await reportPost({ postId: id, reporterId: locals.user.id, reason: typeof reason === 'string' ? reason : '', note });
    if (res.error) return fail(res.status ?? 400, { reportError: res.error });
    return { reported: id };
  },
};
