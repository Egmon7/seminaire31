import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { DATABASE_URL } from '$app/env/private';
import * as schema from './schema.js';

// Une seule connexion partagée, même quand Vite recharge les modules en développement.
const client = (globalThis.__melaPg ??= postgres(DATABASE_URL, { max: 10, idle_timeout: 30 }));

export const db = drizzle(client, { schema });

export async function dbHealth() {
  const [row] = await client`select current_database() as name, now() as now`;
  return row;
}
