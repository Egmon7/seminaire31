<script>
  import { ask, answer } from '#lib/confirm.svelte.js';

  let box = $state();

  $effect(() => {
    if (!box) return;
    if (ask.open && !box.open) box.showModal();
    if (!ask.open && box.open) box.close();
  });
</script>

<dialog class="confirm" bind:this={box} onclose={() => ask.open && answer(false)}
  onclick={(e) => e.target === box && answer(false)} aria-labelledby="confirm-title">
  <h2 id="confirm-title">{ask.title}</h2>
  {#if ask.detail}<p>{ask.detail}</p>{/if}
  <div class="confirm__acts">
    <button type="button" class="btn-secondary" onclick={() => answer(false)}>Annuler</button>
    <button type="button" class="btn-primary" class:danger={ask.danger} onclick={() => answer(true)}>{ask.label}</button>
  </div>
</dialog>

<style>
  .confirm{width:min(27rem,calc(100vw - 2rem));margin:auto;padding:1.5rem;border:1px solid var(--line);border-radius:1.1rem;background:var(--bg-2);color:var(--ink)}
  .confirm::backdrop{background:rgba(0,5,16,.55)}
  h2{font-size:1.1rem;font-weight:600;line-height:1.35}
  p{margin-top:.6rem;color:var(--muted);font-size:.93rem;line-height:1.55}
  .confirm__acts{display:flex;gap:.5rem;justify-content:flex-end;margin-top:1.4rem}
  .danger{background:var(--danger);color:#fff}
</style>
