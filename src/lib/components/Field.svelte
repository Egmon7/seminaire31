<script>
  let { label, name, error = '', hint = '', validate = null, filter = null, value = $bindable(''), ...rest } = $props();
  const id = $derived(`f-${name}`);

  let local = $state('');
  let checked = false;

  const run = (v) => { local = validate && v.trim() ? validate(v) ?? '' : ''; };
  const message = $derived(local || error);
</script>

<div class="field" class:has-error={!!message}>
  <label for={id}>{label}</label>
  <input {id} {name} bind:value
    aria-invalid={!!message} aria-describedby={message || hint ? `${id}-msg` : undefined}
    oninput={(ev) => {
      if (filter) {
        const el = ev.currentTarget, clean = filter(value);
        if (clean !== value) {
          // le curseur reste à sa place (pas de saut en fin de champ)
          const pos = filter(value.slice(0, el.selectionStart ?? value.length)).length;
          el.value = value = clean;
          el.setSelectionRange(pos, pos);
        }
      }
      if (checked || local) run(value);
    }}
    onblur={() => { checked = true; run(value); }}
    {...rest} />
  {#if message}
    <p class="field__error" id="{id}-msg" aria-live="polite">{message}</p>
  {:else if hint}
    <p class="field__hint" id="{id}-msg">{hint}</p>
  {/if}
</div>
