import sharp from 'sharp';
import { readdir, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';

const SRC = 'assets/images-originales';
const OUT = 'static/images';

const IMAGES = {
  heineken: 600, castel: 600, legende: 600, beaufort: 600, exo: 500, turbo: 600,
  verre: 96,
};

await mkdir(OUT, { recursive: true });
const files = await readdir(SRC);

for (const [name, maxH] of Object.entries(IMAGES)) {
  const file = files.find((f) => path.parse(f).name === name);
  if (!file) { console.warn(`introuvable : ${name}`); continue; }
  const src = path.join(SRC, file);
  const dest = path.join(OUT, `${name}.webp`);
  await sharp(src)
    .resize({ height: maxH, withoutEnlargement: true })
    .webp({ quality: 85, alphaQuality: 100, effort: 6 })
    .toFile(dest);
  const [a, b] = await Promise.all([stat(src), stat(dest)]);
  console.log(`${name.padEnd(10)} ${String(Math.round(a.size / 1024)).padStart(4)} Ko -> ${String(Math.round(b.size / 1024)).padStart(3)} Ko`);
}
