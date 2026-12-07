import { str } from '#lib/server/validation.js';
import { parseLocal } from '#lib/server/kinshasa-time.js';
import { prepareImage } from '#lib/server/images.js';
import { saveImage, storageEnabled } from '#lib/server/storage.js';
import { TITLE_MAX, PLACE_MAX, DESC_MAX } from '#lib/server/events.js';

const cleanText = (v) => (typeof v === 'string' ? v.slice(0, 5000) : '')
  .replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '').replace(/\n{3,}/g, '\n\n').trim();

export function readEvent(fd, { isNew }) {
  const values = {
    title: str(fd.get('titre')),
    place: str(fd.get('lieu')),
    description: cleanText(fd.get('description')),
    start: typeof fd.get('debut') === 'string' ? fd.get('debut') : '',
  };
  const errors = {};
  if (values.title.length < 3) errors.titre = 'Donne un titre à l’événement.';
  else if (values.title.length > TITLE_MAX) errors.titre = `${TITLE_MAX} caractères maximum.`;
  if (values.place.length < 2) errors.lieu = 'Indique le lieu.';
  else if (values.place.length > PLACE_MAX) errors.lieu = `${PLACE_MAX} caractères maximum.`;
  if (values.description.length > DESC_MAX) errors.description = `${DESC_MAX} caractères maximum.`;
  const startsAt = parseLocal(values.start);
  if (!startsAt) errors.debut = 'Choisis la date et l’heure.';
  else if (isNew && startsAt < new Date()) errors.debut = 'La date doit être dans le futur.';
  else if (startsAt - Date.now() > 400 * 864e5) errors.debut = 'Date trop lointaine.';

  const poster = fd.get('affiche');
  const file = poster instanceof File && poster.size > 0 ? poster : null;
  if (file && !storageEnabled) errors.affiche = 'L’envoi d’images n’est pas configuré.';

  return { values, errors, ok: Object.keys(errors).length === 0, startsAt, file };
}

// Traite et enregistre l'affiche ; renvoie les colonnes à écrire, ou une erreur.
export async function savePoster(file, eventId) {
  const img = await prepareImage(file, { size: 1400, quality: 80 });
  if (img.error) return { error: img.error };
  const saved = await saveImage(img.buffer, `mela31/events/${eventId}/${Date.now().toString(36)}`);
  if (saved.error) return { error: saved.error };
  return { posterUrl: saved.url, posterId: saved.id, posterWidth: img.width, posterHeight: img.height };
}
