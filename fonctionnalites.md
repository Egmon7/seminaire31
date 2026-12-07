# MELA-31 — Fonctionnalités

Application web de la communauté du séminaire MELA 31 (décembre).
Légende : `[x]` fait · `[ ]` à faire · **V1** = à sortir en premier · **V2** = ensuite · **Plus tard** = si le temps le permet.
« écran prêt » = l'interface existe, il reste à la brancher sur la base de données.

---

## 0. Page d'accueil publique (vitrine)

- [x] Bouteilles 3D qui défilent (fixes à l'écran, images en WebP)
- [x] Titre « SEMINAIRE MELA 31 », accroche et repère « jour N sur 31 »
- [x] Bouton « Se connecter » (ou « Envoyer la photo du jour » si connecté)
- [x] Section « Comment ça marche ? » (4 étapes)
- [x] Sections « Chiffres » et « Classement » de l'accueil — **masquées** (`SHOW_STATS` dans `src/lib/config.js`) : elles utilisent des données inventées, ne pas les réafficher sans les brancher sur la base
- [x] ~~Carte de Kinshasa sur l'accueil~~ — retirée (la carte est dans l'espace membre)
- [x] Header + menu burger + bouton « Créer un compte » / « Mon espace »
- [x] Footer (logo, présentation, liens)
- [ ] Brancher les chiffres et le classement sur les vraies données
- [ ] Pages « Conditions d'utilisation » et « Politique de confidentialité »

---

## 1. 👤 Gestion des membres — V1

- [x] Inscription ouverte — nom, prénom, téléphone, e-mail, mot de passe + confirmation
- [x] Confirmation de l'adresse e-mail obligatoire avant la 1re connexion (lien valable 48 h, bouton « Renvoyer l'e-mail »)
- [x] Connexion / déconnexion (par e-mail ou numéro de téléphone)
- [x] Écran de chargement après connexion (titre + bouteille au hasard qui tourne)
- [x] Mot de passe oublié (lien valable 1 h, envoyé par e-mail)
- [x] Envoi des e-mails via Brevo — ⚠️ autoriser l'IP dans Brevo (Sécurité > IP autorisées), sinon l'envoi est refusé
- [x] Modifier ses informations (nom, prénom, téléphone) — `/moi/parametres`
- [x] Changer son mot de passe (mot de passe actuel demandé)
- [x] Comptes enregistrés dans PostgreSQL (base `mela-31`, tables `users`, `sessions`, `tokens`)
- [x] Photo de profil — compressée, envoyée sur Cloudinary, recadrée sur le visage à l'affichage
- [x] Pseudonyme (unique, 3 à 20 caractères) et biographie (160 caractères)
- [x] Modifier son adresse e-mail (mot de passe demandé, lien de confirmation envoyé à la nouvelle adresse, avis envoyé à l'ancienne)
- [x] Consulter le profil d'un membre — `/membres/[id]`
- [x] Historique personnel des participations — calendrier de décembre sur `/moi` et sur le profil de chaque membre
- [ ] Statut en ligne / hors ligne — **V2** (avec la messagerie)

## 2. 📸 Publications et participations — V1 (cœur du concept)

- [x] **Photo du jour** = la validation : « j'ai bu aujourd'hui » + photo — `/publier`, une seule par jour, coche la case
- [x] **Une seule publication par jour** : la photo du jour, qui apparaît dans les publications. Les autres photos et vidéos → groupe WhatsApp (message sur le fil et sur le formulaire). L'ancienne adresse `/publier/photo` renvoie vers `/publier`
- [x] Dans le fil, les photos du jour portent l'étiquette « Photo du jour » ; classement, calendrier, tableau de bord et export ne comptent que les photos du jour
- [x] Migration `0003_publications_libres` : colonne `posts.kind` (`jour` / `libre`), « une par jour » seulement pour `jour`
- [x] Profil public : bouton « ← Retour » (revient à la page d'avant)
- [x] **Une seule photo par publication** (10 Mo max) — aperçu à taille fixe, retrait avant l'envoi ; le serveur refuse un envoi de plusieurs photos
- [x] À la validation : petite fenêtre verte animée « Boisson du jour validée ! » (), puis retour au fil
- [x] Légende sur chaque publication (280 caractères, retours à la ligne gardés)
- [ ] ~~« Partager mon quartier » en publiant~~ — retiré du formulaire (le serveur n'enregistre plus aucun quartier ; `nearestQuartier` reste dans `src/lib/quartiers.js` pour la future carte)
- [x] Fil des photos du jour — `/fil` :
  - seulement les publications du jour
  - cartes compactes sur fond gris (thème clair) : photo de profil, nom (→ profil), quartier, heure, photo de hauteur fixe, légende (3 lignes)
  - 2 cartes visibles à l'écran : une colonne sur téléphone, deux côte à côte sur ordinateur
  - mise à jour toute seule, sans recharger : toutes les 20 s et au retour sur l'onglet (les publications déjà chargées restent)
  - plusieurs photos : on glisse de l'une à l'autre (compteur 1/3, flèches sur ordinateur)
  - un appui sur une photo l'ouvre en plein écran
  - 8 publications au chargement, la suite arrive toute seule en descendant
- [x] Supprimer sa publication du jour (la case redevient vide, les photos sont effacées du stockage)
- [x] Stockage des photos sur Cloudinary (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` dans `.env`) — testé : envoi, affichage, suppression
  - compression dans le navigateur avant l'envoi (JPEG, côté max 1600 px ; 1024 px pour la photo de profil)
  - côté serveur : 10 Mo max, vrai format vérifié, redimensionnée (1600 px), convertie en WebP, données EXIF/GPS supprimées
  - messages clairs si le fichier est vide, illisible, trop lourd, HEIC, ou si Cloudinary ne répond pas
- [x] ~~Aimer / commenter / réagir avec des emojis~~ — abandonné : on regarde juste les photos
- [ ] Signaler une publication

**Règles :**
- [x] Une participation = un moment partagé, pas une quantité d'alcool (« Régularité, pas quantité »)
- [x] Une seule participation par membre et par journée, même avec plusieurs photos (bloqué aussi dans la base)
- [ ] Une « journée » va de **6 h à 6 h** (heure de Kinshasa) — *à confirmer*. Pour l'instant minuit à minuit ; un seul réglage à changer : `DAY_START_HOUR` dans `src/lib/day.js`
- [x] Migration `0001_roles_publications` (tables `roles`, `posts`, `photos`) — générée et vérifiée, à lancer avec `npm run db:migrate`

## 3. 💬 Conversations et messagerie — V2

**Conversations privées**
- [ ] Envoyer un message à un membre
- [ ] Envoyer des images
- [ ] Répondre à un message précis
- [ ] Réagir avec des emojis
- [ ] Voir si un message a été lu
- [ ] Voir les membres en ligne
- [ ] Messages vocaux — **Plus tard**


## 4. 👥 Communauté — V1 (version simple)

- [x] Page « Aujourd'hui » : jour N sur 31, ta rangée de 31 cases, bouton « Envoyer ma photo du jour »
- [x] Photos du jour des membres sur « Aujourd'hui »
- [ ] Annuaire des membres (recherche par nom / pseudo)
- [ ] Membres récemment inscrits
- [x] Annonces de l'administration — en haut de « Aujourd'hui », jusqu'à leur date de fin
- [x] Signaler une publication (5 raisons + précision facultative, un signalement par membre et par photo, anonyme)
- [x] ~~Règles de la communauté~~ — page retirée (05/12)

## 5. 📍 Localisation — V1

- [ ] Carte des membres visibles — pour l'instant `/carte` affiche seulement « Bientôt disponible » (carte et noms retirés ; le composant `MembersMap` est gardé pour plus tard)
- [ ] Interrupteur « Me rendre visible » — présent, pas encore actif
- [ ] Partager son quartier en publiant — retiré pour l'instant
- [ ] Ajouter un lieu (bar) — **V2**
- [ ] Voir les publications d'un lieu — **V2**

**Règles de confidentialité (décidées, à appliquer côté serveur) :**
- [x] Toujours facultative : chacun choisit de se rendre visible
- [x] Quartier seulement, jamais l'adresse exacte
- [x] Visible 2 h puis effacée automatiquement — le membre peut la réactiver
- [x] Visible uniquement par les membres connectés

## 6. 📅 Événements et rencontres — V1

- [x] Créer, modifier, annuler, rétablir, supprimer un événement (administrateurs)
- [x] Date et heure (Kinshasa), lieu, description, affiche (image facultative)
- [x] « Je viens » / « Je ne viens plus » (`/evenements/[id]`) — refusé si annulé ou passé
- [x] Liste des participants
- [x] Événements à venir et passés (`/evenements`) ; « Prochain événement » sur Aujourd'hui
- [ ] Annonce / rappel par e-mail aux participants — plus tard (quota Brevo)
- [ ] Création par des membres autorisés — **V2**

## 7. 📊 Classement, statistiques et bilans — V1

- [x] Classement — `/classement`, **vraies données** : membres confirmés et non suspendus ayant au moins une photo du jour en décembre, rangée de 31 cases, onglets « Tout décembre » / « 7 derniers jours », égalités par ordre alphabétique, « (toi) » sur sa ligne, nom → profil
- [ ] Sur `/moi` : jours, série en cours, nombre de photos — écran prêt
- [ ] Nombre de membres
- [ ] Nombre de participations
- [ ] Nombre de publications / photos
- [ ] Bilan du jour généré automatiquement (chaque matin à 6 h)
- [ ] Historique des bilans
- [ ] Nombre d'événements organisés — **V2**

**Distinctions (jamais basées sur la quantité d'alcool) :**
- [ ] Membre le plus régulier
- [ ] Membre qui publie le plus de photos
- [ ] Membre le plus actif dans les conversations — **V2**

## 8. 🔔 Notifications — V2

- [ ] Centre de notifications
- [ ] Nouveau commentaire
- [ ] Nouvelle réaction
- [ ] Nouveau message
- [ ] Mention dans une conversation
- [ ] Invitation à un événement
- [ ] Rappel d'un événement
- [ ] Annonce de l'administration
- [ ] Notifications sur le téléphone (push)

## 9. 🛡️ Administration et modération

**V1 (minimum)**
- [x] Table `roles` reliée aux comptes (`users.role_id`) : membre / administrateur / super administrateur
- [x] Passer un compte super admin : `npm run db:superadmin -- ton@email.com` (`--retirer` pour annuler)
- [x] ~~Générer les codes d'invitation~~ — abandonné : inscription ouverte
- [x] Espace administrateur `/admin` (lien « Administration » dans la colonne de gauche et sur `/moi`)
- [x] Vue d'ensemble : membres actifs, non confirmés, suspendus, photos du jour, signalements, événements, photos par jour de décembre
- [x] Membres : recherche (nom, e-mail, téléphone, pseudo), filtres (actifs, non confirmés, suspendus, équipe), fiche détaillée
- [x] Suspendre avec raison (déconnexion immédiate, connexion refusée, photos et profil masqués) / réactiver
- [x] Renvoyer l'e-mail de confirmation, confirmer à la main, envoyer un lien de nouveau mot de passe (3 e-mails max / membre / heure)
- [x] Publications : parcourir jour par jour, supprimer avec raison (photos effacées du stockage)
- [x] Personnes (`/admin/personnes`, admin et super admin) : liste numérotée de ceux qui ont envoyé leur photo du jour, dans l'ordre d'arrivée, avec défilement ; filtre par date (← / calendrier / →) ; « Voir photo » ouvre la photo dans une fenêtre ; boutons « Copier la liste » (texte prêt pour WhatsApp) et « Envoyer sur WhatsApp »
- [x] Signalements : file des photos signalées (les plus signalées d'abord), garder en ligne ou supprimer
- [x] **Activités** (`/admin/activites`) : annonces et événements sur une seule page — boutons « Nouvelle annonce » / « Nouvel événement » qui ouvrent le bon formulaire, liste mélangée (en cours / passées) avec filtre Tout · Annonces · Événements ; un événement s'ouvre sur `/admin/activites/evenement/[id]` (modifier, annuler, supprimer, participants)
- [x] Confirmations dans une fenêtre du site (plus d'alerte du navigateur)
- [x] Migration `0002_admin` : suspension sur `users`, tables `reports`, `announcements`, `events`, `event_attendees`, `admin_logs`, `settings`

**Super administrateur (en plus de tout ce que voit l'admin)**
- [x] Nommer / retirer un administrateur
- [x] Supprimer définitivement un compte (écrire SUPPRIMER pour confirmer)
- [x] Journal de toutes les actions des administrateurs (`/admin/journal`)
- [x] Réglages : inscriptions ouvertes / fermées, photos en décembre seulement, début de journée à 0 h ou 6 h
- [x] Export CSV : liste des membres, participation de décembre (case par jour)
- [ ] Afficher les vrais chiffres sur la page d'accueil — quand la vitrine sera branchée

**Règles de droits (vérifiées côté serveur à chaque page et chaque action)**
- [x] Non-admin : `/admin` répond 404 (la page « n'existe pas »)
- [x] Un admin n'agit que sur les membres ; jamais sur un autre admin, le super admin, ni sur lui-même
- [x] Le rôle super admin ne se donne ni ne se retire depuis le site (seulement `npm run db:superadmin`)
- [x] Changement de rôle → la personne est déconnectée et se reconnecte avec ses nouveaux droits

**V2**
- [ ] Modération des conversations
- [ ] Annonces envoyées aussi par e-mail

## 10. 🔒 Sécurité

- [x] Toutes les données vérifiées côté serveur avant traitement (mêmes règles que dans le navigateur)
- [x] Mots de passe chiffrés (scrypt), jamais stockés en clair
- [x] Session dans un cookie protégé (httpOnly, SameSite) ; jetons e-mail et réinitialisation stockés hachés
- [x] Limite de tentatives : 8 mauvais mots de passe par compte / 15 min (les connexions réussies ne comptent pas)
- [x] Limites aussi sur l'inscription, le renvoi d'e-mail et le mot de passe oublié
- [x] Aucune information révélée sur l'existence d'un compte (mot de passe oublié, renvoi d'e-mail)
- [x] En-têtes de sécurité, pages privées non mises en cache, protection CSRF (en production)
- [x] Redirections après connexion limitées au site (pas de redirection vers un autre site)
- [x] Pages de l'espace membre réservées aux comptes connectés et confirmés — aussi les envois de formulaire (session expirée → retour à la connexion)
- [x] Liens des e-mails toujours construits avec `PUBLIC_URL` en production (le serveur refuse de démarrer sans) : empêche le vol de lien de réinitialisation par en-tête Host truqué
- [x] Redirection après connexion : chemins piégés refusés (`//site`, tabulation, `\`…)
- [x] Mot de passe oublié : 3 demandes max par adresse et par heure (en plus de la limite par visiteur)
- [x] Champs ajoutés au formulaire (rôle, e-mail confirmé…) ignorés ; textes affichés tels quels, jamais interprétés (testé avec `<script>`)
- [x] Publication : deux envois en même temps → un seul accepté, les photos de l'autre sont effacées
- [x] Administration testée avec de vraies requêtes (84 vérifications) : membre et admin sur les pages / actions réservées, admin contre admin ou super admin, rôle super_admin injecté, identifiants piégés, textes `<script>` dans annonces et signalements, faux fichier image en affiche, réglages inventés
- [x] Export CSV protégé contre les formules Excel (`=`, `+`, `-`, `@` en début de cellule)
- [x] Déconnexion complète : cookie et session effacés, rechargement total ; le bouton retour du navigateur ne remontre pas l'espace membre ; l'accueil connecté affiche « Mon fil / Se déconnecter » au lieu de « Se connecter »
- [x] Déconnexion automatique après **3 jours sans visite** (`SESSION_IDLE_DAYS` dans `src/lib/server/auth.js`) ; chaque visite prolonge la session. Session expirée, inconnue ou compte suspendu → cookie effacé, accueil normal avec « Se connecter »
- [x] Déconnexion dans un onglet → les autres onglets ouverts du site se mettent à jour tout seuls
- [x] Audit avant mise en ligne (build de production testé en local) : CSRF (formulaire venu d'un autre site → 403), aucune donnée pour un visiteur non connecté (pages et `__data.json`), même message pour compte inconnu / mauvais mot de passe, redirections piégées, suppression de la publication d'un autre, rôle injecté, actions admin par un membre, envoi > 42 Mo, cookie HttpOnly/SameSite, migrations rejouées sur une base vide = structure identique
- [x] En production, le contenu des e-mails non envoyés (liens de réinitialisation) n'est jamais écrit dans les logs
- [x] Erreurs jamais montrées brutes : le détail technique reste dans les logs du serveur (avec une référence courte), le visiteur voit un message simple

### Pages d'erreur et redémarrages

- [x] Page introuvable (404) : message simple, retour automatique au fil (ou à l'accueil si déconnecté) après 6 s
- [x] Erreur serveur (500) : juste « Un souci sur cette page » + « Retour à l’accueil », retour automatique après 3 s ; jamais de boucle si l’accueil lui-même plante
- [x] Membre qui ouvre `/admin` : renvoyé directement sur son fil
- [x] Session expirée pendant un envoi de formulaire : renvoyé à la connexion
- [x] Serveur qui redémarre ou réseau coupé pendant la navigation : « Le site redémarre » / « Pas de connexion internet », nouvel essai toutes les 3 s, la page se recharge toute seule dès que le site répond (route `/sante`)
- [x] Même chose si on recharge la page pendant la coupure : un petit service worker affiche la page d'attente au lieu de l'erreur du navigateur (il ne garde rien d'autre en cache)
- [x] Base de données indisponible : page de secours statique qui patiente et se recharge
- [x] Nouvelle version mise en ligne : SvelteKit le détecte et recharge la page au lieu de planter

## 11. ✨ Identité du projet — Plus tard

- [x] Repère visuel commun : la rangée de 31 cases (un jour = une case)
- [ ] Moments : album des photos d'une journée
- [ ] Galerie : toutes les photos de la communauté
- [ ] Souvenirs : retrouver ses anciennes publications
- [ ] Salons : discussions thématiques
- [ ] Suggestions : événements et discussions actifs

---

## 12. Navigation de l'espace membre

- [x] Téléphone : barre du bas à 5 onglets — Carte, Classement, **Aujourd'hui** (au centre), Événements, puis Profil (membre) ou **Admin** (admin et super admin)
- [x] Téléphone, dans l'administration : tous les onglets visibles d'un coup (ils passent à la ligne)

- [x] **Téléphone :** en haut à droite : initiales (→ profil) et déconnexion (barre du bas : voir plus haut).
- [x] **Ordinateur :** colonne à gauche — Carte, Aujourd'hui, Classement, Événements (+ Administration pour l'équipe) ; en bas : nom (→ profil) et « Se déconnecter ».
- [x] **Téléphone :** Événements et Administration accessibles depuis `/moi` et la carte « Prochain événement » d'Aujourd'hui (la barre du bas reste à 3).
- [x] Envoyer sa photo : uniquement depuis le bouton de la page Aujourd'hui (`/publier`).
- [x] Profil `/moi` et Paramètres `/moi/parametres`.
- [ ] Messages — **V2** (prendra une place dans la barre du bas)
- [ ] 🔔 Notifications — **V2**

---

## Questions ouvertes

- [ ] Nombre de membres attendus ?
- [ ] Date limite pour la V1 ?
- [ ] Qui sont les administrateurs ? (à nommer depuis `/admin/membres` une fois le super admin créé)
- [ ] Interface uniquement en français, ou aussi en lingala ?
- [ ] Nom de domaine ?
