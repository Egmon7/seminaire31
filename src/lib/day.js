export const DAYS_IN_MONTH = 31;

// startHour : heure à laquelle une nouvelle journée commence (réglage « debut » : 0 ou 6).
export function kinshasaToday(date = new Date(), startHour = 0) {
  const shifted = new Date(date.getTime() - startHour * 36e5);
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'Africa/Kinshasa' })
      .formatToParts(shifted).map((x) => [x.type, x.value]),
  );
  const month = Number(p.month);
  return { year: Number(p.year), month, day: Number(p.day), december: month === 12 };
}

const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (t = kinshasaToday()) => `${t.year}-${pad(t.month)}-${pad(t.day)}`;

export const clock = (date) =>
  new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Kinshasa' })
    .format(new Date(date)).replace(':', ' h ');

export const longDate = (date = new Date()) =>
  new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Kinshasa' }).format(date);

export const initials = (u) => `${u?.prenom?.[0] ?? ''}${u?.nom?.[0] ?? ''}`.toUpperCase();
