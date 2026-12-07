export function reveal(node) {
  node.classList.add('reveal');
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { node.classList.add('in'); io.disconnect(); }
  }, { rootMargin: '-60px' });
  io.observe(node);
  return { destroy: () => io.disconnect() };
}

const fmt = new Intl.NumberFormat('fr-FR');

export function countUp(node, end) {
  node.textContent = '0';
  let raf = 0;
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    const t0 = performance.now(), dur = 1600;
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      node.textContent = fmt.format(Math.round(end * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }, { threshold: 0.6 });
  io.observe(node);
  return { destroy: () => { io.disconnect(); cancelAnimationFrame(raf); } };
}
