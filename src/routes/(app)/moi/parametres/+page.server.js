import { fail } from '@sveltejs/kit';
import { getUser, updateProfile, changePassword, requestEmailChange, setAvatar, SESSION_COOKIE } from '#lib/server/auth.js';
import { validateProfile, pass, str, normalizeEmail, checkEmail, checkPassword, checkConfirm } from '#lib/server/validation.js';
import { prepareImage } from '#lib/server/images.js';
import { saveImage, removeImage, storageEnabled } from '#lib/server/storage.js';
import { sendMail, emailChangeMail, siteUrl } from '#lib/server/mail.js';
import { devInfo } from '#lib/server/confirmation.js';
import { allow } from '#lib/server/rate-limit.js';

export async function load({ locals, url }) {
  const u = await getUser(locals.user.id);
  return {
    profile: { nom: u.nom, prenom: u.prenom, telephone: u.telephone, email: u.email, pseudo: u.pseudo ?? '', bio: u.bio ?? '', avatarUrl: u.avatarUrl },
    photosEnabled: storageEnabled,
    emailChanged: url.searchParams.has('email-modifie'),
  };
}

export const actions = {
  photo: async ({ request, locals }) => {
    if (!allow(`avatar:${locals.user.id}`, 10, 60 * 60e3)) return fail(429, { photo: { error: 'Trop de changements de photo. Réessaie dans une heure.' } });
    const file = (await request.formData()).get('photo');
    const img = await prepareImage(file, { size: 512, square: true, quality: 82 });
    if (img.error) return fail(400, { photo: { error: img.error } });

    const up = await saveImage(img.buffer, `mela31/avatars/${locals.user.id}`);
    if (up.error) return fail(502, { photo: { error: up.error } });
    await setAvatar(locals.user.id, up.url, up.id);
    return { photo: { saved: true } };
  },

  retirerPhoto: async ({ locals }) => {
    const u = await getUser(locals.user.id);
    await removeImage(u?.avatarId);
    await setAvatar(locals.user.id, null, null);
    return { photo: { removed: true } };
  },

  profil: async ({ request, locals }) => {
    const { values, phone, errors, ok } = validateProfile(await request.formData());
    if (!ok) return fail(400, { profil: { values, errors } });
    const res = await updateProfile(locals.user.id, { ...values, telephone: phone });
    if (!res.user) return fail(400, { profil: { values, errors: { [res.field ?? 'nom']: res.error } } });
    return { profil: { saved: true } };
  },

  email: async ({ request, locals, url }) => {
    if (!allow(`email-change:${locals.user.id}`, 5, 60 * 60e3)) {
      return fail(429, { email: { errors: { email: 'Trop de demandes. Réessaie dans une heure.' } } });
    }
    const fd = await request.formData();
    const value = normalizeEmail(str(fd.get('email')));
    const current = pass(fd.get('motdepasse'));
    const errors = {};
    const e = checkEmail(value); if (e) errors.email = e;
    if (!current) errors.motdepasse = 'Indique ton mot de passe actuel.';
    if (Object.keys(errors).length) return fail(400, { email: { value, errors } });

    const res = await requestEmailChange(locals.user.id, value, current);
    if (!res.token) return fail(400, { email: { value, errors: { [res.field === 'current' ? 'motdepasse' : res.field]: res.error } } });

    const link = `${siteUrl(url)}/confirmer-email?token=${res.token}`;
    const sent = await sendMail({ to: value, name: `${res.user.prenom} ${res.user.nom}`, ...emailChangeMail({ prenom: res.user.prenom, link, newEmail: value }) });
    return { email: { sent: value, ...devInfo(sent, link) } };
  },

  motdepasse: async ({ request, locals, cookies }) => {
    if (!allow(`pw:${locals.user.id}`, 5, 15 * 60e3)) {
      return fail(429, { mdp: { errors: { current: 'Trop de tentatives. Réessaie dans quelques minutes.' } } });
    }
    const fd = await request.formData();
    const current = pass(fd.get('current'));
    const password = pass(fd.get('password'));
    const confirm = pass(fd.get('confirm'));

    const errors = {};
    if (!current) errors.current = 'Indique ton mot de passe actuel.';
    const pwErr = checkPassword(password);
    if (pwErr) errors.password = pwErr;
    else { const c = checkConfirm(password, confirm); if (c) errors.confirm = c; }
    if (Object.keys(errors).length) return fail(400, { mdp: { errors } });

    if (!(await changePassword(locals.user.id, current, password, cookies.get(SESSION_COOKIE)))) {
      return fail(400, { mdp: { errors: { current: 'Mot de passe actuel incorrect.' } } });
    }
    return { mdp: { saved: Date.now() } };
  },
};
