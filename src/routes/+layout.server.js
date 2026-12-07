import { todayFor } from '#lib/server/settings.js';

export function load({ locals, url }) {
  url.pathname; // recalcule « today » à chaque navigation (passage de minuit)
  return { user: locals.user, theme: locals.theme, today: todayFor(locals) };
}
