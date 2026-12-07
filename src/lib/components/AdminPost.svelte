<script>
  import { enhance } from '$app/forms';
  import Avatar from '#lib/components/Avatar.svelte';
  import { fit } from '#lib/images.js';
  import { clock } from '#lib/day.js';
  import { REPORT_REASONS } from '#lib/posts.js';
  import { confirmFirst } from '#lib/confirm.svelte.js';

  let { post, dismiss = false } = $props();
  let busy = $state(false);
  let open = $state(false);

  const after = () => {
    busy = true;
    return async ({ update }) => { await update(); busy = false; };
  };
  const send = (title, opts) => confirmFirst(title, { ...opts, onsend: after });
  const reasons = $derived(post.reports
    ? Object.entries(post.reports.reasons.reduce((a, r) => ({ ...a, [r]: (a[r] ?? 0) + 1 }), {}))
    : []);
</script>

<article class="ap panel" id="p-{post.id}">
  <header>
    <a class="adm-who" href="/admin/membres/{post.user.id}">
      <Avatar user={post.user} px={36} />
      <span><strong>{post.user.prenom} {post.user.nom}</strong><small>{post.area ? `${post.area} · ` : ''}{post.day ? `${post.day} · ` : ''}{clock(post.createdAt)}</small></span>
    </a>
  </header>

  <div class="pics" class:solo={post.photos.length === 1}>
    {#each post.photos as ph}
      <a href={ph.url} target="_blank" rel="noopener"><img src={fit(ph.url, 480)} alt="" loading="lazy" width={ph.width} height={ph.height} /></a>
    {/each}
  </div>
  {#if post.caption}<p class="cap">{post.caption}</p>{/if}

  {#if post.reports}
    <div class="rep">
      <strong>{post.reports.total} signalement{post.reports.total > 1 ? 's' : ''}</strong>
      <ul>
        {#each reasons as [r, n]}<li>{REPORT_REASONS[r] ?? r}{n > 1 ? ` (${n})` : ''}</li>{/each}
        {#each post.reports.notes as note}<li class="note">« {note} »</li>{/each}
      </ul>
    </div>
  {/if}

  <footer>
    {#if dismiss}
      <form method="POST" action="?/classer" use:enhance={send('Garder la publication en ligne ?', { detail: 'Les signalements sont classés et la photo reste visible pour tout le monde.', label: 'Garder en ligne' })}>
        <input type="hidden" name="id" value={post.id} />
        <button class="adm-btn" disabled={busy}>Garder en ligne</button>
      </form>
    {/if}
    {#if open}
      <form method="POST" action="?/supprimer" class="del" use:enhance={send(`Supprimer la publication de ${post.user.prenom} ?`, { detail: 'La publication et ses photos sont effacées définitivement. Sa case du jour redevient vide.', label: 'Supprimer', danger: true })}>
        <input type="hidden" name="id" value={post.id} />
        <input class="adm-input" name="raison" maxlength="300" placeholder="Raison de la suppression" required aria-label="Raison de la suppression" />
        <button class="adm-btn adm-btn--danger" disabled={busy}>Supprimer</button>
        <button type="button" class="adm-btn" onclick={() => (open = false)}>Annuler</button>
      </form>
    {:else}
      <button class="adm-btn adm-btn--danger" onclick={() => (open = true)}>Supprimer…</button>
    {/if}
  </footer>
</article>

<style>
  .ap{display:grid;gap:.85rem;padding:1rem}
  .pics{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:.4rem}
  .pics.solo{grid-template-columns:minmax(0,320px)}
  .pics a{display:block;aspect-ratio:1;border-radius:.6rem;overflow:hidden;background:var(--bg)}
  .pics img{width:100%;height:100%;object-fit:cover}
  .cap{white-space:pre-line;font-size:.93rem;line-height:1.5;overflow-wrap:anywhere}
  .rep{padding:.7rem .85rem;border-radius:.75rem;background:color-mix(in oklab,var(--danger) 6%,transparent);border:1px solid color-mix(in oklab,var(--danger) 25%,transparent);font-size:.88rem}
  .rep strong{color:var(--error-strong);font-weight:600}
  .rep ul{margin-top:.35rem;padding-left:1.1rem;list-style:disc;display:grid;gap:.15rem}
  .rep .note{list-style:none;margin-left:-1.1rem;color:var(--muted);overflow-wrap:anywhere}
  footer{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:flex-end}
  .del{display:flex;flex-wrap:wrap;gap:.5rem;flex:1;justify-content:flex-end}
  .del .adm-input{flex:1;min-width:12rem}
</style>
