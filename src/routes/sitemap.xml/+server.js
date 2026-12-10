import { PUBLIC_URL } from '$app/env/private';

// Seules les pages publiques : tout le reste demande un compte.
const PAGES = [
  { path: '/', freq: 'daily', priority: '1.0' },
  { path: '/inscription', freq: 'monthly', priority: '0.6' },
  { path: '/connexion', freq: 'monthly', priority: '0.4' },
  { path: '/conditions', freq: 'yearly', priority: '0.2' },
  { path: '/confidentialite', freq: 'yearly', priority: '0.2' },
];

export function GET({ url }) {
  const origin = PUBLIC_URL || url.origin;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PAGES.map((p) => `  <url><loc>${origin}${p.path}</loc><changefreq>${p.freq}</changefreq><priority>${p.priority}</priority></url>`).join('\n')}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
