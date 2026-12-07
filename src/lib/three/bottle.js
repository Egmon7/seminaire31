import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const ALPHA_MIN = 128;
const WIDTH = 1.22;
const SATURATION = 0.68;
const DARKEN = 0.32;

function mute(r, g, b) {
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const k = 1 - DARKEN * lum;
  return [r, g, b].map((c) => (lum + (c - lum) * SATURATION) * k);
}

function analyseImage(img) {
  const W = img.naturalWidth, H = img.naturalHeight;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, W, H).data;

  const rows = [];
  for (let y = 0; y < H; y++) {
    let l = -1, r = -1;
    for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > ALPHA_MIN) { if (l < 0) l = x; r = x; }
    rows.push(l < 0 ? null : { l, r });
  }
  const top = rows.findIndex(Boolean);
  const bottom = rows.length - 1 - [...rows].reverse().findIndex(Boolean);
  const centers = rows.filter(Boolean).map((o) => (o.l + o.r) / 2).sort((a, b) => a - b);
  const cx = centers[centers.length >> 1];

  const rawR = rows.map((o) => (o ? (o.r - o.l + 1) / 2 : 0));
  const medR = rawR.map((_, y) => {
    const w = rawR.slice(Math.max(top, y - 4), Math.min(bottom, y + 4) + 1).sort((a, b) => a - b);
    return w[w.length >> 1] ?? 0;
  });
  const radius = medR.map((_, y) => {
    if (y < top || y > bottom) return 0;
    const w = medR.slice(Math.max(top, y - 4), Math.min(bottom, y + 4) + 1);
    return w.reduce((a, b) => a + b, 0) / w.length;
  });

  const med = (a) => a.sort((m, n) => m - n)[a.length >> 1];
  const rowColor = [];
  for (let y = 0; y < H; y++) {
    if (y < top || y > bottom || radius[y] < 3) { rowColor.push(null); continue; }
    const rs = [], gs = [], bs = [];
    for (const side of [-1, 1]) {
      for (let k = 0.55; k <= 0.88; k += 0.03) {
        const x = Math.round(cx + side * radius[y] * k), i = (y * W + x) * 4;
        if (d[i + 3] > 200) { rs.push(d[i]); gs.push(d[i + 1]); bs.push(d[i + 2]); }
      }
    }
    rowColor.push(rs.length ? [med(rs), med(gs), med(bs)] : null);
  }
  const valid = rowColor.filter(Boolean);
  const glass = [0, 1, 2].map((c) => med(valid.map((v) => v[c])));
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 255;
  const good = rowColor.map((c) => c && dist(c, glass) < 0.2);
  const fixed = rowColor.map((c, y) => {
    if (good[y]) return c;
    let a = y, b = y;
    while (a > top && !good[a]) a--;
    while (b < bottom && !good[b]) b++;
    const ca = good[a] ? rowColor[a] : glass, cb = good[b] ? rowColor[b] : glass;
    const t = b === a ? 0 : (y - a) / (b - a);
    return [0, 1, 2].map((k) => ca[k] + (cb[k] - ca[k]) * t);
  });
  const blur = Math.max(8, Math.round((bottom - top) * 0.06));
  const colors = fixed.map((_, y) => {
    const win = fixed.slice(Math.max(top, y - blur), Math.min(bottom, y + blur) + 1).filter(Boolean);
    return win.length ? [0, 1, 2].map((k) => win.reduce((s, c) => s + c[k], 0) / win.length) : glass;
  });

  return { W, H, top, bottom, cx, radius, colors };
}

function buildBottle(img, info, HEIGHT = 4.5) {
  const BOTTOM = -HEIGHT / 2;
  const { W, H, top, bottom, cx, radius, colors } = info;
  const S = HEIGHT / (bottom - top);
  const toY = (py) => (bottom - py) * S + BOTTOM;
  const toPy = (Y) => bottom - (Y - BOTTOM) / S;

  const pts = [new THREE.Vector2(0, toY(bottom))];
  const step = Math.max(3, Math.round((bottom - top) / 70));
  for (let y = bottom; y >= top; y -= step) pts.push(new THREE.Vector2(radius[y] * S * WIDTH, toY(y)));
  pts.push(new THREE.Vector2(radius[top] * S * WIDTH, toY(top)), new THREE.Vector2(0, toY(top)));

  const group = new THREE.Group();

  const bodyGeo = new THREE.LatheGeometry(pts, 72);
  const pos = bodyGeo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const py = Math.min(bottom, Math.max(top, Math.round(toPy(pos.getY(i)))));
    const [r, g, b] = mute(...colors[py].map((c) => c / 255));
    tmp.setRGB(r, g, b, THREE.SRGBColorSpace);
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
  }
  bodyGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const bodyMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true });
  group.add(new THREE.Mesh(bodyGeo, bodyMat));

  const glossMat = new THREE.MeshPhysicalMaterial({
    color: 0x000000, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.55,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const gloss = new THREE.Mesh(bodyGeo, glossMat);
  gloss.scale.setScalar(1.003);
  gloss.renderOrder = 4;
  group.add(gloss);

  const decalGeo = new THREE.LatheGeometry(pts, 72, -Math.PI / 2, Math.PI);
  const dp = decalGeo.attributes.position, uv = decalGeo.attributes.uv;
  const rgba = new Float32Array(dp.count * 4);
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < dp.count; i++) {
    const x = dp.getX(i), z = dp.getZ(i);
    const px = cx + x / (S * WIDTH);
    const py = toPy(dp.getY(i));
    uv.setXY(i, px / W, 1 - py / H);
    const phi = Math.abs(Math.atan2(x, z));
    rgba.set([1, 1, 1, 1 - smooth(1.1, 1.5, phi)], i * 4);
  }
  uv.needsUpdate = true;
  decalGeo.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c2 = cv.getContext('2d');
  c2.filter = `saturate(${SATURATION + 0.07}) brightness(0.86)`;
  c2.drawImage(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  const decalMat = new THREE.MeshBasicMaterial({ map: tex, color: 0xdedede, vertexColors: true, transparent: true, toneMapped: false, depthWrite: false });
  const decal = new THREE.Mesh(decalGeo, decalMat);
  decal.scale.setScalar(1.002);
  decal.renderOrder = 3;
  group.add(decal);

  const maxR = Math.max(...radius) * S * WIDTH;
  const GLOSS = 0.4;
  const setOpacity = (o) => { bodyMat.opacity = o; decalMat.opacity = o; glossMat.opacity = o * GLOSS; group.visible = o > 0.01; };
  return { group, decal, decalMat, maxR, bottom: BOTTOM, setOpacity };
}

const SWAY_TIME = 3.6;
const SWAY_ANGLE = 0.42;
const SLIDE_TIME = 1.1;
const SLIDE_X = 4.2;
const DRAG_MAX = 0.6;
const RESUME_AFTER = 2.5;

const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

const sway = (u) => (Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * u) ** 2) / 0.6495;
export function createShowcase(container, { beers, startId, getProgress, onChange, onReady }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    container.dataset.fallback = 'true';
    return null;
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.querySelectorAll('canvas').forEach((c) => c.remove());
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 15);

  const stage = new THREE.Group(); scene.add(stage);

  const slots = new Map();
  let alive = true;
  const loadImage = (src) => new Promise((res, rej) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => res(img); img.onerror = rej;
    img.src = src;
  });
  const images = new Map();
  beers.forEach((b) => loadImage(b.img).then((img) => { if (alive) images.set(b.id, img); }).catch(() => {}));
  const ensure = (b) => {
    if (slots.has(b.id)) return true;
    const img = images.get(b.id);
    if (!img) return false;
    build(b, img);
    return true;
  };

  function build(b, img) {
    {
      const model = buildBottle(img, analyseImage(img), b.height ?? 4.5);
      renderer.initTexture(model.decalMat.map);
      const holder = new THREE.Group();
      holder.add(model.group);
      holder.visible = false;
      stage.add(holder);
      slots.set(b.id, {
        model, holder,
        show(x, opacity, rotY) {
          holder.visible = opacity > 0.01;
          holder.position.x = x;
          model.group.rotation.y = rotY;
          model.setOpacity(opacity);
        },
      });
    }
  }

  const resize = () => {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = innerWidth < 1024 ? 10 : w / h < 0.8 ? 18 : 15;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize); ro.observe(container); resize();

  const el = renderer.domElement;
  let dragging = false, lastX = 0, dragRot = 0, sinceInteraction = Infinity;
  const ac = new AbortController();
  const on = { signal: ac.signal };
  el.addEventListener('pointerdown', (e) => {
    dragging = true; lastX = e.clientX;
    el.style.cursor = 'grabbing'; el.setPointerCapture(e.pointerId);
  });
  addEventListener('pointermove', (e) => {
    if (!dragging) return;
    dragRot = Math.max(-DRAG_MAX, Math.min(DRAG_MAX, dragRot + (e.clientX - lastX) * 0.006));
    lastX = e.clientX;
  }, on);
  addEventListener('pointerup', () => { dragging = false; el.style.cursor = 'grab'; }, on);

  let mx = 0, my = 0;
  addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true, signal: ac.signal });

  let visible = true;
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; });
  io.observe(container);

  let index = Math.max(0, beers.findIndex((b) => b.id === startId));
  let target = -1;
  let phase = 'sway', phaseT = 0, swayRot = 0;
  let pending = null;

  const startSlide = (toIndex) => {
    target = toIndex; phase = 'slide'; phaseT = 0;
    onChange?.(beers[target].id);
  };

  let last = performance.now(), tiltX = 0, tiltY = 0;

  let raf = 0;
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (!visible || document.hidden) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = now / 1000;
    const p = getProgress?.() ?? 0;

    ensure(beers[index]);
    const cur = slots.get(beers[index].id);
    if (!cur) { renderer.render(scene, camera); return; }
    if (onReady) { const fn = onReady; onReady = null; requestAnimationFrame(fn); }
    if (phase === 'sway' && phaseT === 0) ensure(beers[(index + 1) % beers.length]);

    sinceInteraction = dragging ? 0 : sinceInteraction + dt;
    if (!dragging) dragRot *= Math.exp(-dt * 3);
    const autoOK = !reduced && sinceInteraction > (sinceInteraction === Infinity ? 0 : RESUME_AFTER);

    phaseT += dt;
    slots.forEach((s) => { if (s !== cur && (target < 0 || s !== slots.get(beers[target].id))) s.show(0, 0, 0); });

    if (phase === 'sway') {
      if (autoOK) swayRot = sway(Math.min(1, phaseT / SWAY_TIME)) * SWAY_ANGLE;
      else { swayRot *= Math.exp(-dt * 4); phaseT = Math.min(phaseT, 0.0001); }
      cur.show(0, 1, swayRot + dragRot);

      if (pending != null) {
        const i = beers.findIndex((b) => b.id === pending); pending = null;
        if (i !== index && ensure(beers[i])) startSlide(i);
      } else if (autoOK && phaseT >= SWAY_TIME) {
        const n = (index + 1) % beers.length;
        if (ensure(beers[n])) startSlide(n); else phaseT = 0;
      }
    } else if (phase === 'slide') {
      const k = easeInOut(Math.min(1, phaseT / SLIDE_TIME));
      const nxt = slots.get(beers[target].id);
      cur.show(-k * SLIDE_X, 1 - k, swayRot + dragRot - k * 0.5);
      nxt.show((1 - k) * SLIDE_X, k, (1 - k) * 0.5 + dragRot);
      if (phaseT >= SLIDE_TIME) {
        cur.show(0, 0, 0);
        index = target; target = -1;
        phase = 'sway'; phaseT = 0; swayRot = 0;
      }
    }

    const follow = 1 - Math.exp(-dt * 3.6);
    tiltX += (my * 0.1 - tiltX) * follow;
    tiltY += (mx * 0.2 - tiltY) * follow;
    stage.rotation.x = tiltX + Math.sin(p * Math.PI) * 0.12;
    stage.rotation.y = tiltY;
    stage.position.y = reduced ? 0 : Math.sin(t * 1.1) * 0.05;

    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  return {
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      ac.abort();
      ro.disconnect();
      io.disconnect();
      scene.traverse((o) => {
        o.geometry?.dispose();
        [].concat(o.material ?? []).forEach((m) => { m.map?.dispose(); m.dispose(); });
      });
      scene.environment?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
    select(id) {
      if (phase === 'sway' && beers[index].id === id) return;
      pending = id;
    },
  };
}
