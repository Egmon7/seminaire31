// npm run db:superadmin -- ton@email.com            → passe ce compte super admin
// npm run db:superadmin -- ton@email.com --retirer  → le repasse membre
import postgres from 'postgres';

const [email, flag] = process.argv.slice(2);
const remove = flag === '--retirer';

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('Usage : npm run db:superadmin -- ton@email.com [--retirer]');
  process.exit(1);
}
if (!process.env.DATABASE_URL) { console.error('DATABASE_URL manquante dans .env'); process.exit(1); }

const sql = postgres(process.env.DATABASE_URL, { max: 1, connect_timeout: 5, onnotice: () => {} });
try {
  const [user] = await sql`select id, prenom, nom, email_verified from users where email = ${email.trim().toLowerCase()}`;
  if (!user) throw new Error(`Aucun compte avec l'adresse ${email}. Crée d'abord le compte sur le site.`);
  if (!user.email_verified) throw new Error("Ce compte n'a pas encore confirmé son adresse e-mail. Clique d'abord sur le lien reçu.");

  const code = remove ? 'membre' : 'super_admin';
  const [role] = await sql`select id, nom from roles where code = ${code}`;
  if (!role) throw new Error("Table roles vide : lance d'abord npm run db:migrate.");

  await sql`update users set role_id = ${role.id} where id = ${user.id}`;
  await sql`delete from sessions where user_id = ${user.id}`;
  console.log(`${user.prenom} ${user.nom} est maintenant : ${role.nom}. Reconnecte-toi sur le site.`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
