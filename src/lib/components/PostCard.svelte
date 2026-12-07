<script>
  import { enhance } from '$app/forms';
  import Avatar from '#lib/components/Avatar.svelte';
  import { clock } from '#lib/day.js';
  import { fit } from '#lib/images.js';
  import { confirmFirst } from '#lib/confirm.svelte.js';

  let { post, mine = false, eager = false, reported = false, onopen, onreport } = $props();

  const pics = $derived(post.photos);

  let track = $state();
  let current = $state(0);
  let deleting = $state(false);

  function onscroll() {
    const w = track.firstElementChild?.offsetWidth ?? 1;
    current = Math.min(pics.length - 1, Math.round(track.scrollLeft / (w + 8)));
  }
  function go(step) {
    const w = track.firstElementChild?.offsetWidth ?? 0;
    track.scrollBy({ left: step * (w + 8), behavior: 'smooth' });
  }
</script>

<article class="post">
  <header class="post__head">
    <a href="/membres/{post.user.id}" class="who">
      <Avatar user={post.user} px={32} />
      <span class="who__txt">
        <strong>{post.user.prenom} {post.user.nom}</strong>
        <span>{#if post.kind === 'jour'}<em class="tag-day">Photo du jour</em>{/if}{post.area ? `${post.area} · ` : ''}{clock(post.createdAt)}</span>
      </span>
    </a>
    {#if mine}
      <form method="POST" action="/fil?/supprimer" use:enhance={confirmFirst(post.kind === 'jour' ? 'Supprimer ta photo du jour ?' : 'Supprimer cette publication ?', {
        detail: post.kind === 'jour' ? 'Tes photos sont effacées et ta case du jour redevient vide.' : 'Les photos sont effacées. Ta case du jour ne change pas.',
        label: 'Supprimer', danger: true,
        onsend: () => { deleting = true; return async ({ update }) => { await update(); deleting = false; }; },
      })}>
        <input type="hidden" name="id" value={post.id} />
        <button class="post__del" disabled={deleting}>{deleting ? 'Suppression…' : 'Supprimer'}</button>
      </form>
    {:else if onreport}
      <button type="button" class="post__del" disabled={reported} onclick={() => onreport(post)}>{reported ? 'Signalé' : 'Signaler'}</button>
    {/if}
  </header>

  <div class="media" class:multi={pics.length > 1}>
    <div class="track" bind:this={track} {onscroll}>
      {#each pics as p, i}
        <button type="button" class="slide" onclick={() => onopen?.(pics, i)} aria-label="Agrandir la photo {i + 1}">
          <img src={fit(p.url, 900)} alt="Photo {i + 1} de {post.user.prenom}" width={p.width} height={p.height}
            loading={eager && i === 0 ? 'eager' : 'lazy'} decoding="async" />
        </button>
      {/each}
    </div>
    {#if pics.length > 1}
      <span class="count">{current + 1}/{pics.length}</span>
      <button type="button" class="nav nav--prev" aria-label="Photo précédente" disabled={current === 0} onclick={() => go(-1)}>‹</button>
      <button type="button" class="nav nav--next" aria-label="Photo suivante" disabled={current === pics.length - 1} onclick={() => go(1)}>›</button>
    {/if}
  </div>

  {#if post.caption}<p class="post__caption">{post.caption}</p>{/if}
</article>

<style>
  .post{padding:.75rem;border-radius:1rem;background:var(--card);border:1px solid var(--line)}
  .post__head{display:flex;align-items:center;justify-content:space-between;gap:.75rem;margin-bottom:.6rem}
  .who{display:flex;align-items:center;gap:.6rem;min-width:0}
  .who__txt{display:grid;gap:0;min-width:0}
  .who__txt strong{font-weight:600;font-size:.95rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .who__txt span{font-size:.8rem;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .tag-day{font-style:normal;font-weight:600;color:var(--accent);margin-right:.4rem}
  .who:hover strong{text-decoration:underline;text-underline-offset:3px}
  .post__del{flex-shrink:0;font-size:.8rem;color:var(--muted);padding:.3rem .5rem;border-radius:.6rem}
  .post__del:hover{color:var(--ink);background:color-mix(in oklab,var(--ink) 6%,transparent)}

  /* Hauteur fixe : une photo très haute ou très large ne déborde jamais. */
  .media{position:relative}
  .track{display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain}
  .track::-webkit-scrollbar{display:none}
  .slide{flex:0 0 100%;scroll-snap-align:start;height:220px;border-radius:.75rem;overflow:hidden;background:var(--bg-2);padding:0;cursor:zoom-in}
  .multi .slide{flex-basis:88%}
  .slide img{width:100%;height:100%;object-fit:cover;display:block}
  @media(min-width:900px){ .slide{height:240px} }

  .count{position:absolute;top:.5rem;left:.5rem;padding:.15rem .5rem;border-radius:999px;background:rgba(0,5,16,.7);color:#fff;font-size:.75rem;font-variant-numeric:tabular-nums}
  .nav{display:none;position:absolute;top:50%;translate:0 -50%;width:30px;height:30px;border-radius:50%;background:rgba(0,5,16,.7);color:#fff;font-size:1.2rem;line-height:1}
  .nav--prev{left:.5rem}
  .nav--next{right:.5rem}
  .nav:disabled{opacity:0;pointer-events:none}
  @media(hover:hover) and (pointer:fine){ .multi .nav{display:grid;place-items:center} }

  .post__caption{margin-top:.6rem;font-size:.92rem;line-height:1.5;white-space:pre-line;overflow-wrap:anywhere;
    display:-webkit-box;-webkit-line-clamp:3;line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
</style>
