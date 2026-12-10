import { PUBLIC_URL } from '$app/env/private';

// L'espace membre et l'administration sont déjà en noindex (en-tête X-Robots-Tag) ;
// on évite en plus que Google perde du temps à les explorer.
export function GET({ url }) {
  const origin = PUBLIC_URL || url.origin;
  const body = [
    'User-agent: *',
    'Allow: /',
    ...['/fil', '/publier', '/carte', '/classement', '/moi', '/membres', '/media', '/evenements', '/admin',
      '/mot-de-passe-oublie', '/reinitialiser', '/confirmer-email', '/deconnexion', '/sante'].map((p) => `Disallow: ${p}`),
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
