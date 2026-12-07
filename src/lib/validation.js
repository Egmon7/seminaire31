export const NAME_RE = /^[\p{L}][\p{L} '’.-]*$/u;
export const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export function normalizePhone(raw) {
  let s = raw.replace(/[\s.\-()]/g, '');
  if (s.startsWith('00')) s = '+' + s.slice(2);
  if (!/^\+?\d+$/.test(s)) return null;

  const digits = s.replace('+', '');
  let local = null;
  if (digits.startsWith('243') && digits.length === 12) local = digits.slice(3);
  else if (!s.startsWith('+') && digits.startsWith('0') && digits.length === 10) local = digits.slice(1);
  else if (!s.startsWith('+') && digits.length === 9) local = digits;
  if (local) return /^[89]\d{8}$/.test(local) ? '+243' + local : null;

  if (s.startsWith('+') && digits.length >= 8 && digits.length <= 15) return '+' + digits;
  return null;
}

export function checkName(v, label) {
  v = v.trim();
  if (!v) return `Indique ton ${label}.`;
  if (v.length > 50) return `Ton ${label} est trop long (50 caractères maximum).`;
  if (!NAME_RE.test(v)) return `Ton ${label} ne peut contenir que des lettres, espaces, apostrophes et tirets.`;
  return null;
}

export const PSEUDO_RE = /^[a-zA-Z0-9._-]{3,20}$/;
export const BIO_MAX = 160;

export function checkPseudo(v) {
  v = v.trim();
  if (!v) return null;
  if (!PSEUDO_RE.test(v)) return 'De 3 à 20 caractères : lettres sans accent, chiffres, point, tiret ou « _ ».';
  return null;
}

export function checkBio(v) {
  return v.trim().length > BIO_MAX ? `${BIO_MAX} caractères maximum.` : null;
}

export function checkPhone(v) {
  if (!v.trim()) return 'Indique ton numéro de téléphone.';
  if (!normalizePhone(v)) return 'Veuillez bien écrire votre numéro (ex. : 0812345678 ou +243812345678).';
  return null;
}

export const phoneChars = (v) => {
  const plus = /[\d+]/.exec(v)?.[0] === '+' ? '+' : '';
  return plus + v.replace(/\D/g, '').slice(0, 15);
};

export function checkEmail(email) {
  email = email.trim().toLowerCase();
  if (!email) return 'Indique ton adresse e-mail.';
  if (email.length > 254 || !EMAIL_RE.test(email)) return 'Cette adresse e-mail n’est pas valide (ex. : prenom@gmail.com).';
  return null;
}

export function checkPassword(pw) {
  if (!pw) return 'Choisis un mot de passe.';
  if (pw.length < PASSWORD_MIN) return `Le mot de passe doit contenir au moins ${PASSWORD_MIN} caractères.`;
  if (pw.length > PASSWORD_MAX) return 'Le mot de passe est trop long.';
  return null;
}

export function checkConfirm(pw, confirm) {
  if (!confirm) return 'Confirme ton mot de passe.';
  if (pw !== confirm) return 'Les deux mots de passe ne sont pas identiques.';
  return null;
}
