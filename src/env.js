import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value) => (value && value.trim() ? value.trim() : undefined);

export const variables = defineEnvVars({
  BREVO_API_KEY: {
    description: "Clé API Brevo (envoi des e-mails). Vide = pas d'envoi : en développement, les liens s'affichent dans la console.",
    schema: optional,
  },
  MAIL_FROM_EMAIL: {
    description: "Adresse d'expédition des e-mails. Elle doit être validée dans Brevo (Expéditeurs & domaines).",
    schema: optional,
  },
  MAIL_FROM_NAME: {
    description: "Nom affiché comme expéditeur.",
    schema: (value) => optional(value) ?? 'MELA-31',
  },
  DATABASE_URL: {
    description: 'Connexion PostgreSQL, ex. postgres://utilisateur:motdepasse@localhost:5432/mela-31',
    schema: (value) => {
      const url = optional(value);
      if (!url || !/^postgres(ql)?:\/\//.test(url)) throw new Error('DATABASE_URL manquante ou invalide dans .env (postgres://…).');
      return url;
    },
  },
  CLOUDINARY_CLOUD_NAME: {
    description: 'Cloudinary > Settings > API Keys : « Cloud name » en haut de la page (ex. ka4h4lpk).',
    schema: (value) => {
      const v = optional(value);
      if (v && !/^[a-z0-9_-]+$/i.test(v)) throw new Error('CLOUDINARY_CLOUD_NAME invalide : lettres et chiffres seulement (ex. ka4h4lpk).');
      return v;
    },
  },
  CLOUDINARY_API_KEY: {
    description: 'Cloudinary > Settings > API Keys : colonne « API Key » (uniquement des chiffres).',
    schema: (value) => {
      const v = optional(value);
      if (v && !/^\d{6,20}$/.test(v)) throw new Error("CLOUDINARY_API_KEY invalide : c'est la suite de chiffres (colonne « API Key »), pas le secret.");
      return v;
    },
  },
  CLOUDINARY_API_SECRET: {
    description: 'Cloudinary > Settings > API Keys : colonne « API Secret » (cliquer sur l\'œil). Ne jamais le partager.',
    schema: (value) => {
      const v = optional(value);
      if (v && !/^[A-Za-z0-9_-]{10,100}$/.test(v)) throw new Error('CLOUDINARY_API_SECRET invalide (lettres, chiffres, _ et -).');
      return v;
    },
  },
  PUBLIC_URL: {
    description: "Adresse publique du site, utilisée dans les liens des e-mails (ex. https://mela31.com). Obligatoire en production ; vide en local.",
    schema: (value) => {
      const url = optional(value)?.replace(/\/+$/, '');
      if (url && !/^https?:\/\/[^/\s]+$/.test(url)) throw new Error('PUBLIC_URL invalide (ex. https://mela31.com, sans chemin).');
      return url;
    },
  },
});
