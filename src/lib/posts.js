// Une seule photo par publication.
export const MAX_PHOTOS = 1;
export const CAPTION_MAX = 280;
export const PAGE_SIZE = 8;
// Une seule publication par jour : la photo du jour. Le reste passe par le groupe WhatsApp.

export const REPORT_REASONS = {
  inapproprie: 'Contenu choquant ou inapproprié',
  hors_sujet: 'Ce n’est pas une photo du jour',
  personne: 'Montre quelqu’un sans son accord',
  spam: 'Pub ou spam',
  autre: 'Autre raison',
};

export function checkCaption(v) {
  return v.length > CAPTION_MAX ? `${CAPTION_MAX} caractères maximum (${v.length} actuellement).` : '';
}
