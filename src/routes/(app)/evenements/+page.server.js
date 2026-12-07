import { upcomingEvents, pastEvents } from '#lib/server/events.js';

export async function load({ locals }) {
  const [upcoming, past] = await Promise.all([upcomingEvents(locals.user.id), pastEvents(locals.user.id, 12)]);
  return { upcoming, past };
}
