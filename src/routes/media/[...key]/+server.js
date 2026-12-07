import { error } from '@sveltejs/kit';
import { dev } from '$app/env';
import { readFile } from 'node:fs/promises';
import { localPath } from '#lib/server/storage.js';

export async function GET({ params, locals }) {
  if (!dev) error(404);
  if (!locals.user) error(401);
  const p = params.key.endsWith('.webp') && localPath(params.key.slice(0, -5));
  if (!p) error(404);
  const body = await readFile(p).catch(() => null);
  if (!body) error(404);
  return new Response(body, { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'private, max-age=3600' } });
}
