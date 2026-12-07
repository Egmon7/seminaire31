<script>
  import { BEERS } from '#lib/data/beers.js';

  let visible = $state(true);
  let bottle = $state(BEERS[0]);
  $effect.pre(() => { bottle = BEERS[Math.floor(Math.random() * BEERS.length)]; });
</script>

{#if visible}
  <div class="intro" role="status" aria-label="Chargement" onanimationend={(e) => { if (e.animationName.endsWith('intro-out')) visible = false; }}>
    <h1 class="intro__title">
      <span class="line"><span class="word">SÉMINAIRE</span></span>
      <span class="line"><span class="word accent" style="--d:.15s">MELA 31</span></span>
    </h1>

    <div class="spin" aria-hidden="true">
      <img src={bottle.img} alt="" width="400" height="600" />
    </div>
  </div>
{/if}

<style>
  .intro{position:fixed;inset:0;z-index:5000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(2.5rem,8vh,4.5rem);
    background:radial-gradient(60rem 32rem at 50% -8rem, var(--glow), transparent 70%), var(--bg);
    animation:intro-out .45s ease 2.75s forwards}
  @keyframes intro-out{to{opacity:0;visibility:hidden}}

  .intro__title{text-align:center;font-weight:600;font-size:clamp(2.1rem,7vw,4.2rem);line-height:.95;letter-spacing:-.04em}
  .intro__title .line{display:block;overflow:hidden;padding:.14em 0 .06em;margin-top:-.14em}
  .intro__title .word{display:block;transform:translateY(105%);animation:rise 1s var(--ease) forwards;animation-delay:var(--d,0s)}

  .spin{width:160px;height:160px;display:grid;place-items:center;opacity:0;animation:spin-in .4s ease .2s forwards}
  @keyframes spin-in{to{opacity:1}}
  .spin img{width:107px;height:160px;object-fit:contain;
    animation:turn 2.4s cubic-bezier(.45,.05,.35,1) .3s both}
  @keyframes turn{from{transform:rotate(0)}to{transform:rotate(720deg)}}

  @media(prefers-reduced-motion:reduce){
    .intro{animation-delay:1.2s}
    .spin img{animation:none}
  }
</style>
