import { createHash } from 'node:crypto';
import { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } from '$app/env/private';

// Les trois champs remplis = photos activées ; sinon, désactivées.
const cfg = CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET
  ? { cloud: CLOUDINARY_CLOUD_NAME, key: CLOUDINARY_API_KEY, secret: CLOUDINARY_API_SECRET }
  : null;

export const cloudinaryEnabled = !!cfg;

function sign(params) {
  const base = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&');
  return createHash('sha1').update(base + cfg.secret).digest('hex');
}

async function call(action, params, file) {
  const signed = { ...params, timestamp: Math.floor(Date.now() / 1000) };
  const form = new FormData();
  if (file) form.append('file', file);
  for (const [k, v] of Object.entries(signed)) form.append(k, String(v));
  form.append('api_key', cfg.key);
  form.append('signature', sign(signed));

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloud}/image/${action}`, {
    method: 'POST', body: form, signal: AbortSignal.timeout(30_000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Cloudinary ${res.status} : ${json?.error?.message ?? 'réponse inattendue'}`);
  return json;
}

export async function uploadImage(buffer, publicId) {
  if (!cfg) return { error: "L'envoi de photos n'est pas encore configuré." };
  try {
    const json = await call('upload', { public_id: publicId, overwrite: 'true', invalidate: 'true' },
      new Blob([buffer], { type: 'image/webp' }));
    return { url: json.secure_url, id: json.public_id };
  } catch (e) {
    console.error('[Cloudinary] envoi :', e.message);
    return { error: e.name === 'TimeoutError' ? "L'envoi a pris trop de temps. Vérifie ta connexion et réessaie." : "La photo n'a pas pu être enregistrée. Réessaie dans un instant." };
  }
}

export async function deleteImage(publicId) {
  if (!cfg || !publicId) return;
  try { await call('destroy', { public_id: publicId, invalidate: 'true' }); }
  catch (e) { console.error('[Cloudinary] suppression :', e.message); }
}

