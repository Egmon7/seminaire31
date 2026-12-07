import { fail } from '@sveltejs/kit';
import { requireAdmin, logAction, fullName, reasonOf, UUID_RE } from '#lib/server/admin.js';
import { removePostAsAdmin, closeReports } from '#lib/server/posts.js';
import { removeImage } from '#lib/server/storage.js';

export async function deletePostAction({ request, locals }) {
  const me = requireAdmin(locals);
  const fd = await request.formData();
  const id = fd.get('id');
  if (typeof id !== 'string' || !UUID_RE.test(id)) return fail(400, { message: 'Publication introuvable.' });
  const reason = reasonOf(fd.get('raison'));
  if (reason.length < 3) return fail(400, { message: 'Indique la raison de la suppression.', id });
  const res = await removePostAsAdmin(id);
  if (!res) return fail(404, { message: 'Publication introuvable (déjà supprimée ?).' });
  await Promise.allSettled(res.storageIds.map(removeImage));
  await logAction(me, 'publication.supprimee', {
    type: 'membre', id: res.post.userId, label: `${fullName(res.post)}, photo du ${res.post.day}`, details: reason,
  });
  return { ok: 'Publication supprimée.' };
}

export async function dismissReportsAction({ request, locals }) {
  const me = requireAdmin(locals);
  const id = (await request.formData()).get('id');
  if (typeof id !== 'string' || !UUID_RE.test(id)) return fail(400, { message: 'Publication introuvable.' });
  const n = await closeReports(id, me.id);
  if (!n) return fail(404, { message: 'Aucun signalement ouvert sur cette publication.' });
  await logAction(me, 'signalement.classe', { type: 'publication', id, label: `${n} signalement${n > 1 ? 's' : ''}` });
  return { ok: 'Signalement classé : la publication reste en ligne.' };
}
