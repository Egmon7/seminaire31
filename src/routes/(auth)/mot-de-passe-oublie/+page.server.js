import { fail } from '@sveltejs/kit';
import { devInfo } from '#lib/server/confirmation.js';
import { str, normalizeEmail, checkEmail } from '#lib/server/validation.js';
import { createResetToken } from '#lib/server/auth.js';
import { allow } from '#lib/server/rate-limit.js';
import { sendMail, resetMail, siteUrl } from '#lib/server/mail.js';

export const actions = {
  default: async ({ request, url, getClientAddress }) => {
    const email = normalizeEmail(str((await request.formData()).get('email')));
    const error = checkEmail(email);
    if (error) return fail(400, { email, error });
    if (!allow(`reset:${getClientAddress()}`, 5, 60 * 60e3) || !allow(`reset:${email}`, 3, 60 * 60e3)) {
      return fail(429, { email, error: 'Trop de demandes. Réessaie dans une heure.' });
    }

    const found = await createResetToken(email);
    let info = { devLink: null, devReason: null };
    if (found) {
      const { token, user } = found;
      const link = `${siteUrl(url)}/reinitialiser?token=${token}`;
      const ok = await sendMail({ to: user.email, name: `${user.prenom} ${user.nom}`, ...resetMail({ prenom: user.prenom, link }) });
      info = devInfo(ok, link);
    }
    return { sent: true, email, ...info };
  },
};
