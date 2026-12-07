<script>
  import { enhance } from '$app/forms';

  let { email, devLink = null, devReason = '', resent = false, message = '', action } = $props();
  let sending = $state(false);
</script>

<p class="auth-card__sub">Nous avons envoyé un lien de confirmation à <strong>{email}</strong>. Clique dessus pour activer ton compte, puis connecte-toi.</p>
<p class="notice">Pense à regarder dans tes courriers indésirables (spam). Le lien est valable 48&nbsp;heures.</p>

{#if resent}<p class="notice notice--ok" role="status">E-mail renvoyé.</p>{/if}
{#if message}<p class="notice notice--error" role="alert">{message}</p>{/if}
{#if devLink}
  <div class="notice notice--dev">
    <p><strong>Mode développement — l'e-mail n'est pas parti.</strong></p>
    {#if devReason}<p class="dev-reason">{devReason}</p>{/if}
    <p><a href={devLink} data-sveltekit-reload>Ouvrir le lien de confirmation</a></p>
  </div>
{/if}

<form method="POST" {action} class="form" use:enhance={() => { sending = true; return async ({ update }) => { await update({ reset: false }); sending = false; }; }}>
  <input type="hidden" name="email" value={email} />
  <button class="btn-secondary btn-block" disabled={sending}>{sending ? 'Envoi…' : "Renvoyer l'e-mail"}</button>
</form>

<p class="auth-card__alt">Déjà confirmé&nbsp;? <a href="/connexion">Se connecter</a></p>
