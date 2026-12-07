# MELA-31 — Mise en ligne sur le VPS

Adresse : **https://mela-31.prosperegmon.pro** · Serveur : `ssh deploy@194.146.12.230` · Dossier : `/opt/apps/mela-31`

Même modèle que `jeu-chimie` : Docker Compose (app + PostgreSQL privé) derrière Caddy.

```
Internet ──443──▶ Caddy (serveur) ──▶ 127.0.0.1:3031 ──▶ conteneur mela-31 ──réseau interne──▶ mela-31-db
```

| Compte PostgreSQL | Utilisé par | Droits |
|---|---|---|
| `postgres` | personne (administration) | tout |
| `mela31_owner` | migrations uniquement | crée/modifie les tables |
| `mela31_app` | le site | lire / ajouter / modifier / supprimer des lignes, rien d'autre |

---

## 1. Récupérer le code depuis GitHub (une seule fois)

Le serveur reçoit une **clé de déploiement** : elle ne peut que lire ce dépôt, rien d'autre sur ton compte GitHub.

```bash
ssh-keygen -t ed25519 -N "" -C "vps-mela-31" -f ~/.ssh/github_mela31
cat ~/.ssh/github_mela31.pub
```

Sur GitHub : dépôt **mela-31 › Settings › Deploy keys › Add deploy key**, coller la clé, **ne pas** cocher « Allow write access ».

```bash
cat >> ~/.ssh/config <<'EOF'

Host github-mela31
	HostName github.com
	User git
	IdentityFile ~/.ssh/github_mela31
	IdentitiesOnly yes
EOF
chmod 600 ~/.ssh/config

ssh -T github-mela31                     # « Hi …/mela-31! You've successfully authenticated »
cd /opt/apps/mela-31
git clone github-mela31:UTILISATEUR/mela-31.git .     # le point = dans ce dossier (qui doit être vide)
```

> Remplacer `UTILISATEUR/mela-31` par le vrai chemin du dépôt. Les fichiers `.env*` ne sont jamais sur GitHub (`.gitignore`) : ils sont créés à l'étape 2, directement sur le serveur.

## 2. Créer les secrets (sur le serveur, une seule fois)

Les mots de passe sont générés sur le serveur et n'en sortent jamais.

```bash
cd /opt/apps/mela-31
umask 077
PG=$(openssl rand -hex 32); OWN=$(openssl rand -hex 32); APP=$(openssl rand -hex 32)

cat > .env.db <<EOF
POSTGRES_USER=postgres
POSTGRES_PASSWORD=$PG
MELA31_OWNER_PASSWORD=$OWN
MELA31_APP_PASSWORD=$APP
EOF

cat > .env.migrate <<EOF
DATABASE_URL=postgres://mela31_owner:$OWN@db:5432/mela31
EOF

cat > .env <<EOF
DATABASE_URL=postgres://mela31_app:$APP@db:5432/mela31
ORIGIN=https://mela-31.prosperegmon.pro
PUBLIC_URL=https://mela-31.prosperegmon.pro
ADDRESS_HEADER=X-Forwarded-For
BODY_SIZE_LIMIT=42M
BREVO_API_KEY=
MAIL_FROM_EMAIL=
MAIL_FROM_NAME=MELA-31
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
EOF

unset PG OWN APP
nano .env          # remplir Brevo et Cloudinary
ls -l .env*        # doit afficher -rw------- pour les trois
```

## 3. Démarrer la base, migrer, lancer le site

```bash
docker compose up -d db                       # 1er démarrage : crée la base et les 2 comptes
docker compose logs db | grep -i error        # ne doit rien afficher
docker compose run --rm --build migrate       # crée les tables (compte mela31_owner)
docker compose up -d --build app
docker compose ps                             # db « healthy », app « Up »
curl -sI http://127.0.0.1:3031 | head -1      # HTTP/1.1 200 OK
```

## 4. Caddy (HTTPS)

`sudo nano /etc/caddy/Caddyfile`, ajouter à la fin :

```
mela-31.prosperegmon.pro {
	encode zstd gzip
	# Le site envoie déjà nosniff, X-Frame-Options, Referrer-Policy et Permissions-Policy :
	# ne pas les répéter ici (deux valeurs différentes pour le même en-tête = comportement imprévisible).
	header {
		Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"
		-Server
	}
	reverse_proxy 127.0.0.1:3031

	# Pendant un redémarrage ou une mise à jour de l'app : page d'attente qui se recharge toute seule
	# (au lieu de l'erreur 502 de Caddy). Le fichier vient du dossier static/ récupéré avec git à l'étape 1.
	handle_errors {
		@down expression `{err.status_code} in [502, 503, 504]`
		handle @down {
			root * /opt/apps/mela-31/static
			rewrite * /hors-ligne.html
			file_server
		}
	}
}
```

```bash
sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy
```

## 5. Premier super admin

Créer son compte sur le site, confirmer l'e-mail, puis :

```bash
docker compose run --rm migrate node scripts/superadmin.js ton@email.com
```

## 6. Sauvegardes

```bash
sudo mkdir -p /opt/backups/mela-31 && sudo chown deploy: /opt/backups/mela-31
sh /opt/apps/mela-31/deploy/backup.sh         # test
crontab -e                                    # ajouter la ligne :
# 30 3 * * * sh /opt/apps/mela-31/deploy/backup.sh >> /opt/backups/mela-31/backup.log 2>&1
```

Restaurer : `docker exec -i mela-31-db pg_restore -U postgres -d mela31 --clean < fichier.dump`

À prévoir : copier `/opt/backups` hors du VPS (une sauvegarde sur le même serveur ne protège pas d'une panne du serveur).

## 7. Vérifier la sécurité (depuis le PC)

```powershell
curl.exe -sI https://mela-31.prosperegmon.pro          # HSTS et nosniff présents une seule fois chacun ; pas de « Server »
curl.exe -sI http://mela-31.prosperegmon.pro           # redirection 308 vers https
Test-NetConnection 194.146.12.230 -Port 5432           # doit échouer (TcpTestSucceeded : False)
Test-NetConnection 194.146.12.230 -Port 3031           # doit échouer
```

Sur le serveur, vérifier que le site ne peut pas modifier la structure de la base :

```bash
docker exec -it mela-31-db psql -U mela31_app -d mela31 -c "drop table users;"   # doit répondre : must be owner
```

## Mise à jour du site

Après un `git push` depuis le PC :

```bash
cd /opt/apps/mela-31
git pull --ff-only
docker compose run --rm --build migrate && docker compose up -d --build app
docker image prune -f                          # supprime les anciennes images
```

`--ff-only` refuse la mise à jour si quelqu'un a modifié des fichiers directement sur le serveur : on ne corrige jamais le code sur le VPS, toujours sur le PC puis `git push`.

Revenir à la version précédente si la mise à jour casse le site :

```bash
git log --oneline -5                           # repérer le commit d'avant
git checkout <commit> && docker compose up -d --build app
git checkout main                              # une fois la correction poussée sur GitHub
```

> Attention : revenir en arrière ne défait pas une migration déjà appliquée à la base. En cas de doute, restaurer la sauvegarde de la nuit (étape 6).
