import { fail, redirect } from '@sveltejs/kit';
import { checkPassword, checkConfirm, pass } from '#lib/server/validation.js';
import { checkResetToken, resetPassword } from '#lib/server/auth.js';

export async function load({ url }) {
  const token = (url.searchParams.get('token') ?? '').slice(0, 100);
  return { token, valid: await checkResetToken(token) };
}

export const actions = {
  default: async ({ request }) => {
    const fd = await request.formData();
    const token = pass(fd.get('token')).slice(0, 100);
    const password = pass(fd.get('password'));
    const confirm = pass(fd.get('confirm'));

    const errors = {};
    const pw = checkPassword(password); if (pw) errors.password = pw;
    const cf = !pw && checkConfirm(password, confirm); if (cf) errors.confirm = cf;
    if (Object.keys(errors).length) return fail(400, { errors });

    if (!(await resetPassword(token, password))) {
      return fail(400, { expired: true });
    }
    redirect(303, '/connexion?reinitialise');
  },
};
