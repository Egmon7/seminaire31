import { checkName, checkPhone, checkEmail, checkPassword, checkConfirm, checkPseudo, checkBio, normalizePhone } from '../validation.js';

export { normalizePhone, checkEmail, checkPassword, checkConfirm };

export const str = (v) => (typeof v === 'string' ? v.slice(0, 500).trim().replace(/\s+/g, ' ') : '');

export const pass = (v) => (typeof v === 'string' ? v.slice(0, 200) : '');

export const normalizeEmail = (email) => email.trim().toLowerCase();

export function validateProfile(fd) {
  const values = {
    nom: str(fd.get('nom')),
    prenom: str(fd.get('prenom')),
    telephone: str(fd.get('telephone')),
    pseudo: str(fd.get('pseudo')).replace(/^@/, ''),
    bio: str(fd.get('bio')),
  };
  const errors = {};
  const add = (k, msg) => { if (msg) errors[k] = msg; };
  add('nom', checkName(values.nom, 'nom'));
  add('prenom', checkName(values.prenom, 'prénom'));
  add('telephone', checkPhone(values.telephone));
  add('pseudo', checkPseudo(values.pseudo));
  add('bio', checkBio(values.bio));
  const ok = Object.keys(errors).length === 0;
  return { values, phone: ok ? normalizePhone(values.telephone) : null, errors, ok };
}

export function validateSignup(fd) {
  const values = {
    nom: str(fd.get('nom')),
    prenom: str(fd.get('prenom')),
    telephone: str(fd.get('telephone')),
    email: normalizeEmail(str(fd.get('email'))),
  };
  const password = pass(fd.get('password'));
  const confirm = pass(fd.get('confirm'));

  const errors = {};
  const add = (k, msg) => { if (msg) errors[k] = msg; };
  add('nom', checkName(values.nom, 'nom'));
  add('prenom', checkName(values.prenom, 'prénom'));
  add('telephone', checkPhone(values.telephone));
  add('email', checkEmail(values.email));
  add('password', checkPassword(password));
  if (!errors.password) add('confirm', checkConfirm(password, confirm));

  const ok = Object.keys(errors).length === 0;
  return { values, phone: ok ? normalizePhone(values.telephone) : null, password, errors, ok };
}
