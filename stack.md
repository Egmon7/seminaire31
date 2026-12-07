# MELA-31 — Stack technique

Application web (PWA installable), en **JavaScript**, hébergée sur un **VPS**.

---

## Outils

| Rôle | Outil | Pourquoi |
|---|---|---|
| Application (pages + API) | **SvelteKit** (Svelte 5) avec `adapter-node` | Un seul projet pour l'interface et le serveur. Peu de JavaScript envoyé au navigateur : rapide sur mobile. |
| Langage | **JavaScript** (+ annotations JSDoc aux endroits sensibles) | Pas de TypeScript. |
| Base de données | **PostgreSQL** | Relations solides : membres, publications, conversations, événements. |
| Accès à la base | **Drizzle ORM** | Léger, fonctionne en JavaScript, migrations simples. |
| Comptes et sessions | **Better Auth** | Inscription, connexion, sessions par cookie, mot de passe oublié. |
| Temps réel (messagerie, en ligne) | **Socket.IO** | Salons, présence, « lu », reconnexion automatique quand le réseau coupe. |
| Photos | **Disque du VPS + sharp** | Redimensionnement et conversion en WebP à l'envoi (normale + miniature). |
| Tâches planifiées | **node-cron** | Bilan du jour chaque matin à 6 h (heure de Kinshasa). |
| Notifications | **web-push** | Notifications sur téléphone, même app fermée. |
| App installable | **@vite-pwa/sveltekit** | Icône sur l'écran d'accueil, ouverture en plein écran. |
| Carte | **Leaflet** + tuiles OpenStreetMap | Déjà utilisé sur la page d'accueil. |
| 3D page d'accueil | **Three.js** | Code actuel réutilisé tel quel. |

---

## Hébergement (VPS)

| Élément | Choix |
|---|---|
| Serveur web / HTTPS | **Caddy** (certificats HTTPS automatiques, sert aussi les photos) |
| Lancement | **Docker Compose** (app + PostgreSQL) — ou **PM2** sans Docker |
| Sauvegardes | `pg_dump` chaque nuit + copie du dossier des photos |
| Taille conseillée | 2 vCPU, 4 Go de RAM, 40 Go de disque minimum |

> Redémarrages : pour quelqu'un qui n'a jamais ouvert le site (donc sans service worker), Caddy doit servir la page d'attente quand l'app ne répond pas :
>
> ```
> handle_errors 502 503 504 {
>     rewrite * /hors-ligne.html
>     root * /chemin/vers/mela-31/build/client
>     file_server
> }
> ```

> Note : Socket.IO et SvelteKit tournent dans le **même processus Node** grâce à un petit fichier `server.js` qui branche le `handler` de SvelteKit et Socket.IO sur le même serveur HTTP.

---

## Organisation du projet

```
mela-31/
├── src/
│   ├── routes/
│   │   ├── (site)/                ← pages publiques avec header + footer
│   │   │   ├── +page.svelte       ← page d'accueil (vitrine)
│   │   │   └── regles/            ← règles de la communauté
│   │   ├── (auth)/                ← pages de compte (formulaire + bouteilles 3D)
│   │   │   ├── inscription/
│   │   │   ├── connexion/
│   │   │   ├── mot-de-passe-oublie/
│   │   │   └── reinitialiser/     ← nouveau mot de passe (lien reçu)
│   │   ├── deconnexion/           ← POST uniquement
│   │   └── api/                   ← (à venir) publications, likes, commentaires…
│   ├── lib/
│   │   ├── components/            ← Header, Footer, Logo, BottleViewer, KinshasaMap, Field…
│   │   ├── data/                  ← bières + données fictives de la vitrine
│   │   ├── server/                ← code serveur uniquement
│   │   │   ├── auth.js            ← comptes + sessions (temporaire en mémoire → Better Auth)
│   │   │   ├── validation.js      ← validation des formulaires
│   │   │   ├── rate-limit.js      ← limite des tentatives
│   │   │   ├── db/                ← (à venir) schéma Drizzle + connexion PostgreSQL
│   │   │   └── jobs/              ← (à venir) bilan du jour (node-cron)
│   │   ├── three/bottle.js        ← bouteilles 3D
│   │   └── actions.js             ← use:reveal, use:countUp
│   ├── hooks.server.js            ← lit le cookie de session -> locals.user
│   ├── env.js                     ← déclaration des variables d'environnement
│   ├── app.css                    ← styles globaux
│   └── app.html
├── static/                        ← images, favicon (manifest PWA à venir)
├── vite.config.js                 ← config Vite + SvelteKit (plus de svelte.config.js depuis SvelteKit 3)
├── .env.example                   ← modèle du fichier .env (jamais publié)
├── uploads/                       ← (à venir) photos des membres
├── server.js                      ← (à venir) SvelteKit + Socket.IO
├── drizzle/                       ← (à venir) migrations
└── docker-compose.yml             ← (à venir)
```

Commandes : `npm run dev` (développement, http://localhost:5173) · `npm run build` puis `npm start` (production).

> SvelteKit 3 : les imports internes s'écrivent `#lib/...` (et non plus `$lib/...`), les variables d'environnement se lisent avec `$app/env/private`.

---

## Règles de sécurité à respecter

- [ ] Toujours vérifier les droits **côté serveur** (propriétaire d'une publication, rôle admin…)
- [x] Cookies de session `httpOnly`, `secure`, `SameSite=Lax`
- [ ] Limiter les tentatives (connexion, publication) pour éviter les abus
- [ ] Vérifier le type et la taille des photos envoyées
- [ ] Ne jamais afficher de contenu de membre avec `{@html}` (Svelte échappe le texte par défaut)
- [ ] Ne jamais stocker de position GPS précise sans action volontaire du membre
- [ ] Variables secrètes (mot de passe de la base, clés) dans un fichier `.env` jamais publié

---

## Étapes suivantes

1. [ ] Valider la liste des fonctionnalités V1 (`fonctionnalites.md`)
2. [ ] Définir le modèle de données (tables et relations)
3. [ ] Définir les écrans de la V1
4. [x] Initialiser le projet SvelteKit et y intégrer la page d'accueil actuelle
5. [ ] Développer la V1
6. [ ] Mettre en ligne sur le VPS
