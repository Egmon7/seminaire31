<script>
  import Logo from '#lib/components/Logo.svelte';
  import ThemeToggle from '#lib/components/ThemeToggle.svelte';
  let { children } = $props();
</script>

<div class="auth">
  <div class="auth__main">
    <header class="auth__top">
      <Logo />
      <ThemeToggle />
    </header>

    <main class="auth__body">
      <div class="auth__wrap">
        {@render children()}
        <a href="/" class="btn-secondary btn-block auth__back">← Retour à l'accueil</a>
      </div>
    </main>

    <footer class="auth__foot">
      <span>© {new Date().getFullYear()} MELA-31</span>
      <span>Design par Prospere Engeba</span>
    </footer>
  </div>
</div>
