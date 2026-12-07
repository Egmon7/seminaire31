import { defineConfig } from 'drizzle-kit';

try { process.loadEnvFile('.env'); } catch {}

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL manquante dans .env');

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/lib/server/db/schema.js',
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL },
  strict: true,
  verbose: true,
});
