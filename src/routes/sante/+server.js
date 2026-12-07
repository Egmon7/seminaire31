import { dbHealth } from '#lib/server/db/index.js';

// Utilisé par la page d'erreur pour savoir quand le site répond à nouveau.
export async function GET() {
  try {
    await dbHealth();
    return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
