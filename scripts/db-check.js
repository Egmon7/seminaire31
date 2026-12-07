import postgres from 'postgres';

const url = process.env.DATABASE_URL;
if (!url) { console.error('DATABASE_URL manquante dans .env'); process.exit(1); }

const sql = postgres(url, { max: 1, connect_timeout: 5 });
try {
  const [db] = await sql`select current_database() as name, split_part(version(), ',', 1) as version`;
  const [{ count }] = await sql`select count(*)::int as count from information_schema.tables where table_schema = 'public'`;
  console.log(`Connexion OK — base « ${db.name} » (${db.version}), ${count} table(s).`);
} catch (e) {
  console.error('Connexion impossible :', e.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
