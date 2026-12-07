<script>
  import PasswordField from './PasswordField.svelte';
  import { checkPassword, PASSWORD_MIN } from '#lib/validation.js';

  let { label = 'Mot de passe', error = '', confirmError = '' } = $props();

  let pw = $state('');
  let pw2 = $state('');
  let pwLeft = $state(false);
  let pw2Left = $state(false);

  const left = $derived(PASSWORD_MIN - pw.length);
  const pwError = $derived(error || (pwLeft && pw ? checkPassword(pw) ?? '' : ''));
  const pwSuccess = $derived(left <= 0 ? 'Longueur suffisante ✓' : '');
  const pwHint = $derived(pw ? `Encore ${left} caractère${left > 1 ? 's' : ''}.` : `${PASSWORD_MIN} caractères minimum.`);

  const pw2Error = $derived(confirmError ||
    (pw2 && pw2 !== pw && (pw2Left || pw2.length >= pw.length) ? 'Les deux mots de passe ne sont pas identiques.' : ''));
  const pw2Success = $derived(pw2 && pw2 === pw && left <= 0 ? 'Les mots de passe sont identiques ✓' : '');
</script>

<PasswordField {label} bind:value={pw} onblur={() => (pwLeft = true)}
  error={pwError} success={pwSuccess} hint={pwHint} autocomplete="new-password" />
<PasswordField label="Confirme le mot de passe" name="confirm" bind:value={pw2} onblur={() => (pw2Left = true)}
  error={pw2Error} success={pw2Success} autocomplete="new-password" />
