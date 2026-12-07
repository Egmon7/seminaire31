// Communes de Kinshasa (position approximative du centre, pour la carte).
export const QUARTIERS = [
  { name: 'Bandalungwa', lat: -4.342, lng: 15.287 },
  { name: 'Barumbu', lat: -4.315, lng: 15.322 },
  { name: 'Bumbu', lat: -4.365, lng: 15.29 },
  { name: 'Gombe', lat: -4.303, lng: 15.306 },
  { name: 'Kalamu', lat: -4.345, lng: 15.313 },
  { name: 'Kasa-Vubu', lat: -4.335, lng: 15.3 },
  { name: 'Kimbanseke', lat: -4.43, lng: 15.4 },
  { name: 'Kinshasa', lat: -4.323, lng: 15.312 },
  { name: 'Kintambo', lat: -4.3265, lng: 15.2725 },
  { name: 'Kisenso', lat: -4.415, lng: 15.34 },
  { name: 'Lemba', lat: -4.401, lng: 15.319 },
  { name: 'Limete', lat: -4.37, lng: 15.345 },
  { name: 'Lingwala', lat: -4.3215, lng: 15.2985 },
  { name: 'Makala', lat: -4.38, lng: 15.3 },
  { name: 'Maluku', lat: -4.07, lng: 15.57 },
  { name: 'Masina', lat: -4.385, lng: 15.392 },
  { name: 'Matete', lat: -4.385, lng: 15.338 },
  { name: 'Matonge', lat: -4.3335, lng: 15.3165 },
  { name: 'Mont-Ngafula', lat: -4.43, lng: 15.27 },
  { name: 'Ndjili', lat: -4.395, lng: 15.38 },
  { name: 'Ngaba', lat: -4.392, lng: 15.315 },
  { name: 'Ngaliema', lat: -4.358, lng: 15.25 },
  { name: 'Ngiri-Ngiri', lat: -4.348, lng: 15.293 },
  { name: 'Nsele', lat: -4.39, lng: 15.5 },
  { name: 'Selembao', lat: -4.375, lng: 15.275 },
];

export const QUARTIER_NAMES = QUARTIERS.map((q) => q.name);
export const isQuartier = (v) => QUARTIER_NAMES.includes(v);

// Quartier le plus proche d'une position GPS. Au-delà de MAX_KM du centre le plus proche,
// on considère que la personne n'est pas à Kinshasa.
const MAX_KM = 15;
export function nearestQuartier(lat, lng) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  const k = Math.cos((lat * Math.PI) / 180);
  let best = null, bestKm = Infinity;
  for (const q of QUARTIERS) {
    const km = Math.hypot(lat - q.lat, (lng - q.lng) * k) * 111.32;
    if (km < bestKm) { bestKm = km; best = q.name; }
  }
  return bestKm <= MAX_KM ? best : null;
}
