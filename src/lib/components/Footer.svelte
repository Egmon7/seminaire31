<script>
  import Logo from './Logo.svelte';
  import { SHOW_STATS } from '#lib/config.js';
  const year = new Date().getFullYear();
</script>

<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-brand">
        <Logo />
        <p class="footer-brand__text">La plateforme du séminaire MELA&nbsp;31&nbsp;: partage tes moments du mois de décembre, retrouve tes amis et suis les participations de la communauté.</p>
      </div>

      <nav class="footer-links" aria-label="Navigation du pied de page">
        <p class="footer-links__title">Navigation</p>
        <a href="/">Accueil</a>
        {#if SHOW_STATS}<a href="/#classement">Participations</a>{/if}
        <a href="/#comment">Fonctionnement</a>
      </nav>

      <nav class="footer-links" aria-label="Informations légales">
        <p class="footer-links__title">Informations</p>
        <a href="/conditions">Conditions d'utilisation</a>
        <a href="/confidentialite">Politique de confidentialité</a>
      </nav>
    </div>

    <div class="site-footer__inner">
      <span>© {year} MELA-31</span>
      <span>Design par Prospere Engeba</span>
    </div>
  </div>
</footer>
