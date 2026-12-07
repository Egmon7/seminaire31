import { fail } from '@sveltejs/kit';
import { dev } from '$app/env';
import { createEmailToken, unverifiedUser } from './auth.js';
import { sendMail, confirmationMail, siteUrl, mailError } from './mail.js';
import { str, normalizeEmail, checkEmail } from './validation.js';
import { allow } from './rate-limit.js';

export const devInfo = (ok, link) => (dev && !ok ? { devLink: link, devReason: mailError() } : { devLink: null, devReason: null });

export async function sendConfirmation(user, url) {
  const link = `${siteUrl(url)}/confirmer-email?token=${await createEmailToken(user.id)}`;
  const ok = await sendMail({ to: user.email, name: `${user.prenom} ${user.nom}`, ...confirmationMail({ prenom: user.prenom, link }) });
  return devInfo(ok, link);
}

export async function resendAction({ request, url, getClientAddress }) {
  const email = normalizeEmail(str((await request.formData()).get('email')));
  if (checkEmail(email)) return fail(400, { sent: true, email: '', message: 'Adresse e-mail non valable.' });
  if (!allow(`resend:${getClientAddress()}`, 6, 60 * 60e3) || !allow(`resend:${email}`, 3, 60 * 60e3)) {
    return fail(429, { sent: true, email, message: 'Trop de demandes. Réessaie dans une heure.' });
  }
  const user = await unverifiedUser(email);
  const info = user ? await sendConfirmation(user, url) : { devLink: null, devReason: null };
  return { resent: true, sent: true, email, ...info };
}
