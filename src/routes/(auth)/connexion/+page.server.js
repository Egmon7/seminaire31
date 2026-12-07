import { fail, redirect } from '@sveltejs/kit';
import { str, pass, normalizeEmail, normalizePhone } from '#lib/server/validation.js';
import { checkCredentials, startSession, INTRO_COOKIE } from '#lib/server/auth.js';
import { resendAction } from '#lib/server/confirmation.js';
import { blocked, fail as failed, clear } from '#lib/server/rate-limit.js';

const LOCK_MS = 15 * 60e3;
import { safeNext } from '#lib/server/redirect.js';

export function load({ url }) {
  const suite = url.searchParams.get('suite');
  return {
    reset: url.searchParams.has('reinitialise'),
    confirmed: url.searchParams.has('confirme'),
    suite: suite ? safeNext(suite) : null,
  };
}

export const actions = {
  entrer: async ({ request, url, cookies, getClientAddress }) => {
    const fd = await request.formData();
    const identifiant = str(fd.get('identifiant'));
    const password = pass(fd.get('password'));

    const errors = {};
    if (!identifiant) errors.identifiant = 'Indique ton e-mail ou ton numéro de téléphone.';
    if (!password) errors.password = 'Indique ton mot de passe.';
    if (Object.keys(errors).length) return fail(400, { identifiant, errors });
    const isEmail = identifiant.includes('@');
    const id = isEmail ? normalizeEmail(identifiant) : normalizePhone(identifiant) ?? identifiant;
    const ipKey = `login-fail:${getClientAddress()}`;
    const idKey = `login-fail:${id}`;
    if (blocked(idKey, 8, LOCK_MS) || blocked(ipKey, 40, LOCK_MS)) {
      return fail(429, { identifiant, message: 'Trop de mots de passe incorrects. Réessaie dans 15 minutes.' });
    }

    const user = await checkCredentials({
      email: isEmail ? id : null,
      telephone: isEmail ? null : normalizePhone(identifiant),
      password,
    });
    if (!user) {
      failed(ipKey); failed(idKey);
      return fail(400, { identifiant, message: 'Identifiant ou mot de passe incorrect.' });
    }
    clear(idKey);
    if (!user.emailVerified) return fail(403, { identifiant, unverified: true, email: user.email });
    if (user.suspendedAt) return fail(403, { identifiant, message: 'Ce compte est suspendu. Contacte l’équipe MELA 31 si tu penses que c’est une erreur.' });

    await startSession(cookies, user.id);
    cookies.set(INTRO_COOKIE, '1', { path: '/', httpOnly: true, sameSite: 'lax', maxAge: 60 });
    const suite = url.searchParams.get('suite');
    redirect(303, suite ? safeNext(suite) : '/fil');
  },
  renvoyer: resendAction,
};
