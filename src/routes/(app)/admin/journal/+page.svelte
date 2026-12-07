<script>
  let { data } = $props();

  const ACTIONS = {
    'membre.suspendu': 'a suspendu',
    'membre.reactive': 'a réactivé',
    'membre.confirme': 'a confirmé l’e-mail de',
    'membre.mail_confirmation': 'a renvoyé l’e-mail de confirmation à',
    'membre.mail_reinitialisation': 'a envoyé un lien de mot de passe à',
    'membre.supprime': 'a supprimé le compte de',
    'role.admin': 'a nommé administrateur',
    'role.membre': 'a retiré le rôle administrateur à',
    'publication.supprimee': 'a supprimé une publication de',
    'signalement.classe': 'a classé un signalement',
    'annonce.creee': 'a publié l’annonce',
    'annonce.terminee': 'a retiré l’annonce',
    'annonce.supprimee': 'a supprimé l’annonce',
    'evenement.cree': 'a créé l’événement',
    'evenement.modifie': 'a modifié l’événement',
    'evenement.annule': 'a annulé l’événement',
    'evenement.retabli': 'a rétabli l’événement',
    'evenement.supprime': 'a supprimé l’événement',
    'reglage.modifie': 'a changé le réglage',
    'export.membres': 'a exporté la liste des membres',
    'export.participation': 'a exporté la participation',
  };
  const when = (d) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Kinshasa' }).format(new Date(d));
  const href = (l) => (l.targetType === 'membre' && l.action !== 'membre.supprime' ? `/admin/membres/${l.targetId}`
    : l.targetType === 'evenement' && l.action !== 'evenement.supprime' ? `/admin/activites/evenement/${l.targetId}` : null);
</script>

<svelte:head><title>Journal — Administration MELA-31</title></svelte:head>

<h1 class="adm-h">Journal</h1>
<p class="muted lead">Tout ce que font les administrateurs, du plus récent au plus ancien.</p>

{#if data.logs.length === 0}
  <p class="adm-empty">Rien pour l’instant.</p>
{:else}
  <ol class="log">
    {#each data.logs as l (l.id)}
      <li>
        <time datetime={l.createdAt}>{when(l.createdAt)}</time>
        <p>
          <strong>{l.actorName}</strong> {ACTIONS[l.action] ?? l.action}
          {#if l.targetLabel}
            {#if href(l)}<a href={href(l)}>{l.targetLabel}</a>{:else}<span class="target">{l.targetLabel}</span>{/if}
          {/if}
        </p>
        {#if l.details}<p class="details">{l.details}</p>{/if}
      </li>
    {/each}
  </ol>
  {#if data.more}<a class="adm-btn more" href="?avant={encodeURIComponent(data.more)}">Plus ancien →</a>{/if}
{/if}

<style>
  .lead{margin:.35rem 0 1.25rem;font-size:.92rem}
  .log{border:1px solid var(--line);border-radius:1rem;background:var(--bg-2)}
  .log li{display:grid;grid-template-columns:7.5rem 1fr;gap:.2rem 1rem;padding:.75rem 1rem;border-bottom:1px solid var(--line);font-size:.92rem}
  .log li:last-child{border-bottom:0}
  time{color:var(--muted);font-size:.84rem;padding-top:.1rem}
  strong{font-weight:600}
  a{text-decoration:underline;text-underline-offset:2px}
  .target{font-weight:500}
  .details{grid-column:2;color:var(--muted);font-size:.85rem;overflow-wrap:anywhere}
  .more{margin-top:1rem}
  @media (max-width:600px){.log li{grid-template-columns:1fr}.details{grid-column:1}}
</style>
