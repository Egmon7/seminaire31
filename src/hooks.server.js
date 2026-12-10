import { randomUUID } from 'node:crypto';
import { redirect } from '@sveltejs/kit';
import { dev, building } from '$app/env';
import { PUBLIC_URL } from '$app/env/private';
import { readSession, publicUser, purgeExpired } from '#lib/server/auth.js';
import { THEME_COOKIE, THEME_COLORS, readTheme } from '#lib/theme.js';
import { getSettings } from '#lib/server/settings.js';
import { isAdmin } from '#lib/roles.js';

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(self), geolocation=(self), microphone=()',
};

export function init() {
  if (!dev && !building && !PUBLIC_URL) {
    throw new Error('PUBLIC_URL manquant dans .env : obligatoire en production (liens des e-mails).');
  }
}

const MEMBER_AREA = /^\/(fil|publier|carte|classement|moi|membres|media|evenements|admin)(\/|$)/;
const ADMIN_AREA = /^\/admin(\/|$)/;
// Pages à ne jamais voir dans Google : espace membre, administration, liens personnels envoyés par e-mail.
const NOINDEX = /^\/(fil|publier|carte|classement|moi|membres|media|evenements|admin|mot-de-passe-oublie|reinitialiser|confirmer-email|deconnexion|sante)(\/|$)/;

let lastPurge = 0;

export async function handle({ event, resolve }) {
  if (Date.now() - lastPurge > 36e5) {
    lastPurge = Date.now();
    purgeExpired().catch((e) => console.error('[purge]', e.message));
  }

  const [user, settings] = await Promise.all([readSession(event.cookies), getSettings()]);
  event.locals.user = user ? publicUser(user) : null;
  event.locals.settings = settings;

  // Double barrière : chaque page et action admin revérifie le rôle, mais rien ne passe ici sans.
  // Un membre qui tape /admin retourne simplement sur son fil.
  if (ADMIN_AREA.test(event.url.pathname) && event.locals.user && !isAdmin(event.locals.user)) {
    if (event.request.method === 'GET') redirect(303, '/fil');
    return new Response('Page introuvable', { status: 404 });
  }

  // Espace membre sans session : on renvoie à la connexion avant qu'aucune page ne charge quoi que ce soit.
  if (!event.locals.user && MEMBER_AREA.test(event.url.pathname)) {
    redirect(303, `/connexion?suite=${encodeURIComponent(event.url.pathname)}`);
  }

  const theme = readTheme(event.cookies.get(THEME_COOKIE));
  event.locals.theme = theme;

  const response = await resolve(event, {
    transformPageChunk: ({ html }) => html.replace('%mela.theme%', theme).replace('%mela.themecolor%', THEME_COLORS[theme]),
  });
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) response.headers.set(k, v);
  if (NOINDEX.test(event.url.pathname)) response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  if (MEMBER_AREA.test(event.url.pathname) || /^\/(connexion|inscription|mot-de-passe-oublie|reinitialiser|confirmer-email)/.test(event.url.pathname)) {
    response.headers.set('Cache-Control', 'no-store');
  }
  return response;
}

// Le détail (et la référence) reste dans les logs du serveur ; le visiteur ne voit qu'un message simple.
export function handleError({ error, kind, event }) {
  if (kind !== 'unknown') return;
  const ref = randomUUID().slice(0, 8);
  console.error(`[erreur ${ref}] ${event.request.method} ${event.url.pathname}`, error);
  return { status: 500, message: 'Erreur interne' };
}
