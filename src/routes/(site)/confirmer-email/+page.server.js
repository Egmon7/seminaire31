import { redirect } from '@sveltejs/kit';
import { confirmEmail } from '#lib/server/auth.js';
import { sendMail, emailChangedNotice } from '#lib/server/mail.js';

export async function load({ url, locals }) {
  const token = (url.searchParams.get('token') ?? '').slice(0, 100);
  const result = await confirmEmail(token);
  if (!result) return { taken: false };
  if (result.taken) return { taken: true };

  if (result.kind === 'email') {
    const u = result.user;
    void sendMail({ to: result.oldEmail, name: `${u.prenom} ${u.nom}`, ...emailChangedNotice({ prenom: u.prenom, newEmail: u.email }) });
    redirect(303, locals.user ? '/moi/parametres?email-modifie' : '/connexion?email-modifie');
  }
  redirect(303, '/connexion?confirme');
}
