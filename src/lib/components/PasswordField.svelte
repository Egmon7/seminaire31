<script>
  let { label, name = 'password', error = '', hint = '', success = '',
        autocomplete = 'current-password', value = $bindable(''), onblur } = $props();
  let visible = $state(false);
  const id = $derived(`f-${name}`);
</script>

<div class="field" class:has-error={!!error} class:is-ok={!error && !!success}>
  <label for={id}>{label}</label>
  <div class="field__pw">
    <input {id} {name} type={visible ? 'text' : 'password'} maxlength="128" bind:value {onblur}
      {autocomplete} aria-invalid={!!error} aria-describedby={error || success || hint ? `${id}-msg` : undefined} />
    <button type="button" class="field__toggle" onclick={() => (visible = !visible)}
      aria-pressed={visible} aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>{visible ? 'Masquer' : 'Afficher'}</button>
  </div>
  {#if error}
    <p class="field__error" id="{id}-msg" aria-live="polite">{error}</p>
  {:else if success}
    <p class="field__ok" id="{id}-msg" aria-live="polite">{success}</p>
  {:else if hint}
    <p class="field__hint" id="{id}-msg">{hint}</p>
  {/if}
</div>
