<script>
  import { enhance } from '$app/forms';
  import Avatar from '#lib/components/Avatar.svelte';
  import { ROLES } from '#lib/roles.js';
  import { fit } from '#lib/images.js';
  import { confirmFirst } from '#lib/confirm.svelte.js';

  let { data, form } = $props();
  const m = $derived(data.member);
  let busy = $state(false);

  const date = (d, time = false) => new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric', month: 'long', year: 'numeric', ...(time ? { hour: '2-digit', minute: '2-digit' } : {}), timeZone: 'Africa/Kinshasa',
  }).format(new Date(d));

  const after = () => {
    busy = true;
    return async ({ update }) => { await update({ reset: false }); busy = false; };
  };
  const send = (title, opts = {}) => (title ? confirmFirst(title, { ...opts, onsend: after }) : after);
  const name = $derived(`${m.prenom} ${m.nom}`);
</script>

<svelte:head><title>{m.prenom} {m.nom} — Administration MELA-31</title></svelte:head>

<a href="/admin/membres" class="back">← Membres</a>

<header class="who">
  <Avatar user={m} px={64} />
  <div>
    <h1 class="adm-h">{m.prenom} {m.nom}</h1>
    <p class="muted">{m.pseudo ? `@${m.pseudo} · ` : ''}inscrit le {date(m.createdAt)}</p>
    <p class="tags">
      <span class="adm-tag" class:adm-tag--ok={m.role !== 'membre'}>{ROLES[m.role].nom}</span>
      {#if m.suspendedAt}<span class="adm-tag adm-tag--bad">Suspendu</span>{/if}
      {#if !m.emailVerified}<span class="adm-tag adm-tag--warn">E-mail non confirmé</span>{/if}
    </p>
  </div>
</header>

{#if form?.ok}<p class="notice notice--ok" role="status">{form.ok}</p>{/if}
{#if form?.message}<p class="notice notice--error" role="alert">{form.message}</p>{/if}
{#if form?.devLink}<p class="notice notice--dev">E-mail non parti en dev ({form.devReason}). Lien : <a href={form.devLink}>{form.devLink}</a></p>{/if}

<div class="cols">
  <section class="panel">
    <h2>Coordonnées</h2>
    <dl>
      <dt>E-mail</dt><dd>{m.email}</dd>
      <dt>Téléphone</dt><dd>{m.telephone}</dd>
      {#if m.bio}<dt>Bio</dt><dd>{m.bio}</dd>{/if}
      {#if m.suspendedAt}
        <dt>Suspendu le</dt><dd>{date(m.suspendedAt, true)}</dd>
        <dt>Raison</dt><dd>{m.suspendedReason ?? '—'}</dd>
      {/if}
    </dl>
    {#if !m.suspendedAt && m.emailVerified}<a class="adm-btn" href="/membres/{m.id}">Voir le profil public</a>{/if}
  </section>

  <section class="panel">
    <h2>Actions</h2>
    {#if data.isSelf}
      <p class="muted">C’est ton propre compte : gère-le depuis <a href="/moi/parametres">tes paramètres</a>.</p>
    {:else if !data.canManage}
      <p class="muted">{m.role === 'super_admin' ? 'Le super administrateur ne se gère pas depuis le site.' : 'Seul le super administrateur peut agir sur un administrateur.'}</p>
    {:else}
      {#key `${m.id}${m.role}${m.suspendedAt}${m.emailVerified}`}
      <div class="actions">
        {#if !m.emailVerified}
          <form method="POST" action="?/renvoyer" use:enhance={send()}><button class="adm-btn" disabled={busy}>Renvoyer l’e-mail de confirmation</button></form>
          <form method="POST" action="?/confirmer" use:enhance={send('Confirmer l’e-mail à la main ?', { detail: `Le compte de ${name} sera activé sans qu’il ou elle clique sur le lien reçu.`, label: 'Confirmer l’e-mail' })}>
            <button class="adm-btn" disabled={busy}>Confirmer l’e-mail à la main</button>
          </form>
        {/if}
        <form method="POST" action="?/reinitialiser" use:enhance={send('Envoyer un lien de nouveau mot de passe ?', { detail: `Un e-mail part à ${m.email}. Le lien est valable 1 heure.`, label: 'Envoyer' })}>
          <button class="adm-btn" disabled={busy}>Envoyer un lien de nouveau mot de passe</button>
        </form>

        {#if m.suspendedAt}
          <form method="POST" action="?/reactiver" use:enhance={send(`Réactiver le compte de ${name} ?`, { detail: 'La personne pourra de nouveau se connecter et ses photos réapparaissent.', label: 'Réactiver' })}><button class="adm-btn" disabled={busy}>Réactiver le compte</button></form>
        {:else}
          <form method="POST" action="?/suspendre" class="stack" use:enhance={send(`Suspendre ${name} ?`, { detail: 'La personne est déconnectée tout de suite, ne peut plus se connecter, et ses photos et son profil sont masqués. Tu pourras la réactiver.', label: 'Suspendre', danger: true })}>
            <label class="adm-label" for="raison">Suspendre le compte</label>
            <input id="raison" class="adm-input" name="raison" maxlength="300" placeholder="Raison (visible dans le journal)" required />
            <button class="adm-btn adm-btn--danger" disabled={busy}>Suspendre</button>
          </form>
        {/if}

        {#if data.isSuper}
          <form method="POST" action="?/role" class="stack" use:enhance={send(m.role === 'admin' ? `Retirer le rôle administrateur à ${name} ?` : `Nommer ${name} administrateur ?`, m.role === 'admin' ? { detail: 'La personne redevient membre et perd l’accès à l’administration. Elle sera déconnectée.', label: 'Repasser en membre', danger: true } : { detail: 'La personne pourra gérer les membres, supprimer des publications, traiter les signalements, publier des annonces et créer des événements. Elle sera déconnectée et devra se reconnecter.', label: 'Nommer administrateur' })}>
            <span class="adm-label">Rôle</span>
            <input type="hidden" name="role" value={m.role === 'admin' ? 'membre' : 'admin'} />
            <button class="adm-btn" disabled={busy}>{m.role === 'admin' ? 'Repasser en membre' : 'Nommer administrateur'}</button>
          </form>

          <details class="danger">
            <summary>Supprimer définitivement le compte</summary>
            <form method="POST" action="?/supprimer" class="stack" use:enhance={send(`Supprimer le compte de ${name} ?`, { detail: 'Le compte, ses photos du jour et sa photo de profil sont effacés définitivement.', label: 'Supprimer définitivement', danger: true })}>
              <p class="small muted">Le compte, ses photos du jour et sa photo de profil sont effacés. Impossible de revenir en arrière.</p>
              <input class="adm-input" name="raison" maxlength="300" placeholder="Raison (facultatif)" />
              <input class="adm-input" name="confirmation" autocomplete="off" placeholder="Écris SUPPRIMER" required />
              <button class="adm-btn adm-btn--danger" disabled={busy}>Supprimer le compte</button>
            </form>
          </details>
        {/if}
      </div>
      {/key}
    {/if}
  </section>
</div>

<section class="posts">
  <h2>Photos du jour <span class="muted">({m.posts.length})</span></h2>
  {#if m.posts.length === 0}
    <p class="adm-empty">Aucune photo envoyée.</p>
  {:else}
    <div class="thumbs">
      {#each m.posts as p (p.id)}
        <a href="/admin/publications?jour={p.day}#p-{p.id}" title={p.caption ?? ''}>
          {#if p.cover}<img src={fit(p.cover, 240)} alt="" loading="lazy" />{/if}
          <span>{Number(p.day.slice(8, 10))} {p.day.slice(5, 7) === '12' ? 'déc.' : p.day.slice(5, 7)}</span>
        </a>
      {/each}
    </div>
  {/if}
</section>

<style>
  .back{display:inline-block;margin-bottom:1rem;color:var(--muted);font-size:.9rem}
  .who{display:flex;align-items:center;gap:1rem;margin-bottom:1rem}
  .who p{margin-top:.2rem;font-size:.9rem}
  .tags{display:flex;gap:.35rem;flex-wrap:wrap}
  .cols{display:grid;gap:1rem;margin-top:1.25rem}
  @media (min-width:860px){.cols{grid-template-columns:1fr 1fr}}
  h2{font-size:1rem;font-weight:600;margin-bottom:.9rem}
  dl{display:grid;grid-template-columns:auto 1fr;gap:.45rem 1rem;font-size:.92rem;margin-bottom:1rem}
  dt{color:var(--muted)}
  dd{overflow-wrap:anywhere}
  .actions{display:grid;gap:.85rem}
  .actions .adm-btn{width:100%}
  .stack{display:grid;gap:.5rem;padding-top:.85rem;border-top:1px solid var(--line)}
  .danger summary{cursor:pointer;color:var(--error-strong);font-size:.9rem;padding-top:.85rem;border-top:1px solid var(--line)}
  .danger .stack{border:0;padding-top:.6rem}
  .posts{margin-top:1.75rem}
  .thumbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:.5rem}
  .thumbs a{position:relative;aspect-ratio:1;border-radius:.75rem;overflow:hidden;background:var(--bg-2);border:1px solid var(--line)}
  .thumbs img{width:100%;height:100%;object-fit:cover}
  .thumbs span{position:absolute;left:.4rem;bottom:.4rem;padding:.1rem .45rem;border-radius:999px;background:rgba(0,5,16,.7);color:#fff;font-size:.75rem}
</style>
