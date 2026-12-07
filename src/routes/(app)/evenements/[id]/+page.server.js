import { error, fail } from '@sveltejs/kit';
import { getEvent, attendees, setAttendance } from '#lib/server/events.js';
import { allow } from '#lib/server/rate-limit.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function found(params, userId) {
  if (!UUID_RE.test(params.id)) error(404, 'Événement introuvable');
  const event = await getEvent(params.id, userId);
  if (!event) error(404, 'Événement introuvable');
  return event;
}

export async function load({ params, locals }) {
  const event = await found(params, locals.user.id);
  const { posterId, ...pub } = event;
  return { event: pub, attendees: await attendees(event.id) };
}

export const actions = {
  default: async ({ request, params, locals }) => {
    const event = await found(params, locals.user.id);
    if (event.cancelledAt) return fail(409, { message: 'Cet événement est annulé.' });
    if (event.past) return fail(409, { message: 'Cet événement est passé.' });
    if (!allow(`rsvp:${locals.user.id}`, 30, 60 * 60e3)) return fail(429, { message: 'Doucement ! Réessaie dans un moment.' });
    const yes = (await request.formData()).get('vient') === 'oui';
    await setAttendance(event.id, locals.user.id, yes);
    return { ok: true };
  },
};
