import { fail, redirect } from '@sveltejs/kit';
import { randomUUID } from 'node:crypto';
import { dayKey } from '#lib/day.js';
import { todayFor } from '#lib/server/settings.js';
import { MAX_PHOTOS, checkCaption } from '#lib/posts.js';
import { prepareImage } from '#lib/server/images.js';
import { saveImage, removeImage, storageEnabled } from '#lib/server/storage.js';
import { postOfDay, insertPost } from '#lib/server/posts.js';
import { allow } from '#lib/server/rate-limit.js';

const ALREADY = 'Tu as déjà envoyé ta photo du jour. Rendez-vous demain pour la case suivante.';
const CLOSED = 'Les photos s’envoient en décembre. Rendez-vous le 1er décembre !';

const cleanText = (v) => (typeof v === 'string' ? v.slice(0, 2000) : '')
  .replace(/\r\n?/g, '\n')
  .replace(/[\u0000-\u0009\u000B-\u001F\u007F​-‏‪-‮⁦-⁩]/g, '')
  .replace(/[ \t]+\n/g, '\n')
  .replace(/\n{3,}/g, '\n\n')
  .trim();

const isClosed = (locals, today) => locals.settings.decembre === 'oui' && !today.december;

export async function publishLoad(locals) {
  const today = todayFor(locals);
  return {
    already: !!(await postOfDay(locals.user.id, dayKey(today))),
    closed: isClosed(locals, today),
    photosEnabled: storageEnabled,
  };
}

export function publishAction() {
  return async ({ request, locals }) => {
    const userId = locals.user.id;
    if (!storageEnabled) return fail(503, { errors: { photos: "L'envoi de photos n'est pas encore configuré." } });
    const today = todayFor(locals);
    if (isClosed(locals, today)) return fail(403, { errors: { photos: CLOSED } });
    if (!allow(`post:${userId}`, 12, 60 * 60e3)) return fail(429, { errors: { photos: 'Trop d’envois en peu de temps. Réessaie dans une heure.' } });

    const day = dayKey(today);
    if (await postOfDay(userId, day)) return fail(409, { already: true, errors: { photos: ALREADY } });

    const fd = await request.formData();
    const files = fd.getAll('photos').filter((f) => f instanceof File && f.size > 0);
    const caption = cleanText(fd.get('caption'));
    const values = { caption };

    const errors = {};
    if (files.length === 0) errors.photos = 'Ajoute au moins une photo.';
    else if (files.length > MAX_PHOTOS) errors.photos = 'Une seule photo par envoi.';
    const c = checkCaption(caption); if (c) errors.caption = c;
    if (Object.keys(errors).length) return fail(400, { values, errors });

    const prepared = [];
    for (const [i, file] of files.entries()) {
      const img = await prepareImage(file, { size: 1600, quality: 80 });
      if (img.error) return fail(400, { values, errors: { photos: files.length > 1 ? `Photo ${i + 1} : ${img.error}` : img.error } });
      prepared.push(img);
    }

    const id = randomUUID();
    const saved = await Promise.all(prepared.map((img, i) => saveImage(img.buffer, `mela31/posts/${id}/${i + 1}`)));
    const cleanup = () => Promise.all(saved.filter((s) => s.id).map((s) => removeImage(s.id)));
    const failed = saved.find((s) => s.error);
    if (failed) { await cleanup(); return fail(502, { values, errors: { photos: failed.error } }); }

    const res = await insertPost({
      id, userId, day, caption, area: null,
      images: saved.map((s, i) => ({ ...s, width: prepared[i].width, height: prepared[i].height })),
    });
    if (res.taken) { await cleanup(); return fail(409, { already: true, errors: { photos: ALREADY } }); }

    redirect(303, '/fil?publie');
  };
}
