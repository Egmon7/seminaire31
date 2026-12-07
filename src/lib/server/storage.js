import { dev } from '$app/env';
import { mkdir, writeFile, rm, rmdir } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { uploadImage, deleteImage, cloudinaryEnabled } from '#lib/server/cloudinary.js';

// Sans Cloudinary, en dev seulement, les photos vont dans uploads/ (servi par /media).
export const LOCAL_ROOT = resolve('uploads');
const useLocal = !cloudinaryEnabled && dev;

export const storageEnabled = cloudinaryEnabled || useLocal;

const KEY_RE = /^mela31\/[a-z0-9-]+(\/[a-z0-9-]+)*$/;

export function localPath(key) {
  if (!KEY_RE.test(key)) return null;
  const p = resolve(LOCAL_ROOT, `${key}.webp`);
  return p.startsWith(LOCAL_ROOT + sep) ? p : null;
}

export async function saveImage(buffer, key) {
  if (!useLocal) return uploadImage(buffer, key);
  const p = localPath(key);
  if (!p) return { error: "La photo n'a pas pu être enregistrée." };
  await mkdir(dirname(p), { recursive: true });
  await writeFile(p, buffer);
  return { url: `/media/${key}.webp?v=${Date.now()}`, id: key };
}

export async function removeImage(id) {
  if (!id) return;
  if (!useLocal) return deleteImage(id);
  const p = localPath(id);
  if (!p) return;
  await rm(p, { force: true });
  await rmdir(dirname(p)).catch(() => {}); // seulement s'il est vide
}
