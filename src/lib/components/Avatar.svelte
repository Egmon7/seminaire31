<script>
  import { initials } from '#lib/day.js';
  import { sized } from '#lib/images.js';

  let { user, px = 44, class: cls = '' } = $props();
  let broken = $state(false);
  const src = $derived(user?.avatarUrl && !broken ? sized(user.avatarUrl, Math.round(px * 2)) : null);
</script>

<span class="avatar {cls}" style:width="{px}px" style:height="{px}px" style:font-size="{Math.max(10, px * 0.34)}px">
  {#if src}
    <img {src} alt="" width={px} height={px} loading="lazy" decoding="async" onerror={() => (broken = true)} />
  {:else}
    {initials(user)}
  {/if}
</span>
