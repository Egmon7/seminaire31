import sharp from 'sharp';

export const MAX_UPLOAD_MB = 10;
const ACCEPTED = new Set(['jpeg', 'png', 'webp', 'avif', 'heif', 'gif', 'tiff']);

export async function prepareImage(file, { size = 1600, square = false, quality = 80 } = {}) {
  if (!(file instanceof File) || file.size === 0) return { error: 'Choisis une photo.' };
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) return { error: `La photo dépasse ${MAX_UPLOAD_MB} Mo.` };

  const input = Buffer.from(await file.arrayBuffer());
  const opts = { limitInputPixels: 60_000_000, failOn: 'error', animated: false };

  let meta;
  try { meta = await sharp(input, opts).metadata(); }
  catch { return { error: "Ce fichier n'est pas une image lisible." }; }
  if (!ACCEPTED.has(meta.format)) return { error: 'Format non pris en charge. Utilise une photo JPG, PNG ou WebP.' };

  try {
    const { data, info } = await sharp(input, opts)
      .rotate()
      .resize(square
        ? { width: size, height: size, fit: 'cover', position: 'attention' }
        : { width: size, height: size, fit: 'inside', withoutEnlargement: true })
      .webp({ quality, effort: 4 })
      .toBuffer({ resolveWithObject: true });
    return { buffer: data, width: info.width, height: info.height };
  } catch (e) {
    console.error('[images] traitement :', e.message);
    return { error: meta.format === 'heif'
      ? 'Les photos HEIC ne sont pas prises en charge ici. Choisis une photo JPG ou PNG.'
      : "Cette photo n'a pas pu être traitée. Essaie avec une autre." };
  }
}
