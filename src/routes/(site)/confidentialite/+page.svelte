<script>
  import { page } from '$app/state';
</script>

<svelte:head>
  <title>Politique de confidentialité — MELA-31</title>
  <meta name="description" content="Quelles données MELA-31 collecte, pourquoi, où elles sont stockées, combien de temps et comment les faire supprimer." />
  <link rel="canonical" href="{page.url.origin}/confidentialite" />
</svelte:head>

<main class="page">
  <div class="container"><article class="prose legal">
    <h1 class="h2">Politique de confidentialité</h1>
    <p class="legal__date">Dernière mise à jour : 10 décembre 2026</p>

    <h2>Ce que nous collectons</h2>
    <ul>
      <li><strong>Ton compte</strong> : nom, prénom, numéro de téléphone, adresse e-mail, et si tu le souhaites un pseudo, une courte bio et une photo de profil.</li>
      <li><strong>Ton mot de passe</strong> : il n'est jamais enregistré en clair, seulement sous une forme chiffrée qu'on ne peut pas relire.</li>
      <li><strong>Ta participation</strong> : tes photos du jour, leur légende, les jours où tu as participé (y compris ceux déclarés dans le formulaire d'inscription au séminaire), tes signalements et tes inscriptions aux événements.</li>
      <li><strong>Ta connexion</strong> : un cookie de session pour rester connecté, et un cookie qui retient le thème clair ou sombre. Aucun cookie publicitaire, aucun outil de suivi.</li>
    </ul>

    <h2>Pourquoi</h2>
    <p>Uniquement pour faire fonctionner le séminaire : te reconnaître, afficher ta participation et le classement, t'envoyer les e-mails du compte (confirmation, mot de passe oublié) et permettre aux administrateurs de modérer. Tes données ne sont ni vendues, ni louées, ni utilisées pour de la publicité.</p>

    <h2>Qui les voit</h2>
    <ul>
      <li>Les membres connectés voient ton nom, ta photo de profil, tes photos du jour et ta place au classement.</li>
      <li>Sur la page d'accueil publique, seuls ton prénom et l'initiale de ton nom peuvent apparaître dans le top 5.</li>
      <li>Ton numéro de téléphone et ton adresse e-mail ne sont visibles que par les administrateurs du séminaire.</li>
    </ul>

    <h2>Où elles sont stockées</h2>
    <ul>
      <li>La base de données est hébergée sur un serveur privé, accessible uniquement en HTTPS.</li>
      <li>Les photos sont stockées chez Cloudinary.</li>
      <li>Les e-mails du compte sont envoyés par Brevo, qui ne reçoit que ton adresse, ton prénom et le contenu du message.</li>
    </ul>

    <h2>Combien de temps</h2>
    <p>Tant que ton compte existe. Une session inactive expire au bout de 3 jours. Les liens envoyés par e-mail expirent au bout de 1 à 48 heures. Quand un compte est supprimé, ses photos et ses informations sont supprimées avec lui.</p>

    <h2>Tes droits</h2>
    <p>Tu peux modifier tes informations à tout moment depuis ton profil. Pour obtenir une copie de tes données ou faire supprimer ton compte, demande-le à un administrateur dans le groupe WhatsApp MELA 31 : la suppression est faite rapidement et définitivement.</p>

    <a href="/" class="btn-primary page__back">Retour à l'accueil</a>
  </article></div>
</main>
