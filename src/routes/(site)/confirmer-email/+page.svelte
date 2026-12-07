<script>
  let { data } = $props();
</script>

<svelte:head><title>Confirmation de l'adresse e-mail — MELA-31</title></svelte:head>

<main class="page">
  <div class="container"><div class="prose">
    <h1 class="h2">Lien non valable</h1>
    {#if data.taken}
      <p class="block__intro">Cette adresse e-mail est déjà utilisée par un autre compte. Ton adresse n'a pas été modifiée.</p>
    {:else}
      <p class="block__intro">Ce lien a déjà été utilisé ou a expiré (il est valable 48&nbsp;heures). Connecte-toi&nbsp;: si ton compte n'est pas encore activé, tu pourras recevoir un nouveau lien.</p>
    {/if}
    <a href="/connexion" class="btn-primary page__back">Se connecter</a>
  </div></div>
</main>
