// Kinshasa = UTC+1 toute l'année (pas d'heure d'été).
const OFFSET = '+01:00';

// « 2026-12-24T19:30 » saisi dans un <input type="datetime-local"> → Date, ou null.
export function parseLocal(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return null;
  const d = new Date(`${v}:00${OFFSET}`);
  if (Number.isNaN(d.getTime())) return null;
  return toLocalInput(d) === v ? d : null; // refuse le 31 février & co
}

export function toLocalInput(date) {
  const d = new Date(new Date(date).getTime() + 36e5);
  return d.toISOString().slice(0, 16);
}
