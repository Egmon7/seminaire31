import { fail } from '@sveltejs/kit';
import { validateSignup } from '#lib/server/validation.js';
import { createUser } from '#lib/server/auth.js';
import { sendConfirmation, resendAction } from '#lib/server/confirmation.js';
import { allow } from '#lib/server/rate-limit.js';

export const load = ({ locals }) => ({ closed: locals.settings.inscriptions === 'fermees' });

export const actions = {
  creer: async ({ request, url, getClientAddress, locals }) => {
    if (locals.settings.inscriptions === 'fermees') {
      return fail(403, { message: 'Les inscriptions sont fermées pour le moment.' });
    }
    if (!allow(`signup:${getClientAddress()}`, 30, 60 * 60e3)) {
      return fail(429, { message: 'Trop de tentatives. Réessaie dans une heure.' });
    }

    const { values, phone, password, errors, ok } = validateSignup(await request.formData());
    if (!ok) return fail(400, { values, errors });

    const { user, field, error } = await createUser({
      nom: values.nom, prenom: values.prenom, telephone: phone,
      email: values.email, password,
    });
    if (!user) return fail(400, { values, errors: { [field]: error } });

    return { sent: true, email: user.email, ...(await sendConfirmation(user, url)) };
  },
  renvoyer: resendAction,
};
