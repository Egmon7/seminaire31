import { dev } from '$app/env';
import { BREVO_API_KEY, MAIL_FROM_EMAIL, MAIL_FROM_NAME, PUBLIC_URL, CLOUDINARY_CLOUD_NAME } from '$app/env/private';

export const mailEnabled = !!(BREVO_API_KEY && MAIL_FROM_EMAIL);

// En production, jamais l'adresse de la requête : un en-tête Host truqué enverrait les liens vers un autre site.
export function siteUrl(url) {
  if (PUBLIC_URL) return PUBLIC_URL;
  if (dev) return url.origin;
  throw new Error('PUBLIC_URL manquant dans .env : obligatoire en production pour les liens des e-mails.');
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

let lastMailError = '';
export const mailError = () => lastMailError;

function explain(status, body) {
  const ip = /unrecognised IP address ((?:\d{1,3}\.){3}\d{1,3}|[0-9a-f:]+)/i.exec(body);
  if (ip) return `Brevo bloque l'adresse IP ${ip[1]} : autorise-la sur app.brevo.com/security/authorised_ips (ou désactive le blocage par IP).`;
  if (status === 401) return 'Clé API Brevo refusée : vérifie BREVO_API_KEY dans .env.';
  if (/sender/i.test(body)) return `Adresse expéditrice ${MAIL_FROM_EMAIL} non validée dans Brevo (Expéditeurs).`;
  return `Brevo a répondu ${status}.`;
}

export async function sendMail(mail) {
  const ok = await deliver(mail);
  if (ok) lastMailError = '';
  return ok;
}

async function deliver({ to, name, subject, html, text }) {
  if (!mailEnabled) {
    lastMailError = 'BREVO_API_KEY ou MAIL_FROM_EMAIL manquant dans .env.';
    // Le contenu (liens de connexion, de réinitialisation) ne s'affiche qu'en développement, jamais dans les logs du serveur.
    if (dev) console.log(`\n[e-mail non envoyé : BREVO_API_KEY ou MAIL_FROM_EMAIL manquant]\nÀ : ${to}\nObjet : ${subject}\n${text}\n`);
    else console.error(`[e-mail non envoyé] ${lastMailError}`);
    return false;
  }
  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { email: MAIL_FROM_EMAIL, name: MAIL_FROM_NAME },
        to: [{ email: to, ...(name ? { name } : {}) }],
        subject, htmlContent: html, textContent: text,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      const body = await res.text();
      lastMailError = explain(res.status, body);
      console.error(`[Brevo] échec ${res.status} : ${body}`);
      return false;
    }
    return true;
  } catch (e) {
    lastMailError = "Impossible de joindre Brevo (connexion internet ?).";
    console.error('[Brevo] erreur réseau :', e);
    return false;
  }
}

// Le verre doit être sur une adresse publique (une messagerie ne voit pas localhost) et en PNG (Outlook ignore le WebP).
const LOGO = CLOUDINARY_CLOUD_NAME
  ? `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/mela31/marque/verre.png`
  : PUBLIC_URL ? `${PUBLIC_URL}/images/verre-mail.png` : null;

const brand = () => `<table role="presentation" cellpadding="0" cellspacing="0"><tr>
${LOGO ? `<td style="padding-right:10px;vertical-align:middle"><img src="${esc(LOGO)}" width="32" height="32" alt="" style="display:block;border:0;width:32px;height:32px"></td>` : ''}
<td style="vertical-align:middle;font-size:18px;font-weight:bold;color:#0a0f1c">MELA-31</td></tr></table>`;

function layout(title, body, button) {
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#f4f5f7;font-family:Arial,Helvetica,sans-serif;color:#0a0f1c">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:12px">
<tr><td style="padding:28px 28px 8px">${brand()}</td></tr>
<tr><td style="padding:8px 28px 0"><h1 style="margin:0 0 12px;font-size:20px">${esc(title)}</h1>${body}</td></tr>
${button ? `<tr><td style="padding:20px 28px 8px"><a href="${esc(button.href)}" style="display:inline-block;background:#000510;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:10px">${esc(button.label)}</a></td></tr>
<tr><td style="padding:12px 28px 28px;font-size:12px;color:#6b7280;line-height:1.5">Si le bouton ne marche pas, copie ce lien dans ton navigateur :<br><a href="${esc(button.href)}" style="color:#6b7280;word-break:break-all">${esc(button.href)}</a></td></tr>` : '<tr><td style="padding:0 0 20px"></td></tr>'}
</table></td></tr></table></body></html>`;
}
const p = (t) => `<p style="margin:0 0 10px;font-size:15px;line-height:1.6">${t}</p>`;

export function confirmationMail({ prenom, link }) {
  return {
    subject: 'Confirme ton adresse e-mail — MELA-31',
    html: layout(`Bienvenue ${prenom} !`,
      p('Ton compte MELA-31 est créé. Confirme ton adresse e-mail pour pouvoir récupérer ton compte si tu oublies ton mot de passe.') +
      p('Le lien est valable 48 heures.'),
      { href: link, label: 'Confirmer mon adresse' }),
    text: `Bienvenue ${prenom} !\n\nConfirme ton adresse e-mail (lien valable 48 h) :\n${link}\n`,
  };
}

export function resetMail({ prenom, link }) {
  return {
    subject: 'Choisis un nouveau mot de passe — MELA-31',
    html: layout(`Salut ${prenom},`,
      p('Tu as demandé à changer ton mot de passe. Clique sur le bouton pour en choisir un nouveau. Le lien est valable une heure.') +
      p("Si ce n'est pas toi, ignore simplement cet e-mail : ton mot de passe actuel reste valable."),
      { href: link, label: 'Choisir un nouveau mot de passe' }),
    text: `Salut ${prenom},\n\nPour choisir un nouveau mot de passe (lien valable 1 h) :\n${link}\n\nSi ce n'est pas toi, ignore cet e-mail.\n`,
  };
}

export function emailChangeMail({ prenom, link, newEmail }) {
  return {
    subject: 'Confirme ta nouvelle adresse e-mail — MELA-31',
    html: layout(`Salut ${prenom},`,
      p(`Tu as demandé à utiliser <strong>${esc(newEmail)}</strong> pour ton compte MELA-31. Clique sur le bouton pour confirmer.`) +
      p("Le lien est valable 48 heures. Si ce n'est pas toi, ignore cet e-mail : rien ne changera."),
      { href: link, label: 'Confirmer cette adresse' }),
    text: `Salut ${prenom},\n\nPour confirmer ta nouvelle adresse (${newEmail}), ouvre ce lien (valable 48 h) :\n${link}\n`,
  };
}

export function emailChangedNotice({ prenom, newEmail }) {
  return {
    subject: 'Ton adresse e-mail a été modifiée — MELA-31',
    html: layout(`Salut ${prenom},`,
      p(`L'adresse e-mail de ton compte MELA-31 est maintenant <strong>${esc(newEmail)}</strong>.`) +
      p("Si ce n'est pas toi, réponds à cet e-mail ou contacte l'organisation du séminaire au plus vite.")),
    text: `Salut ${prenom},\n\nL'adresse e-mail de ton compte MELA-31 est maintenant ${newEmail}.\nSi ce n'est pas toi, contacte l'organisation au plus vite.\n`,
  };
}