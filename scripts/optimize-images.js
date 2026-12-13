/**
 * Converts the oversized PNGs in public/images to WebP and writes resized
 * variants for the sizes the site actually displays.
 *
 * This needs `sharp`, which is a native binary and therefore NOT installed by
 * default — the project deliberately keeps its dependency list short. Install
 * it once, run this once, and you can remove it again:
 *
 *   npm install --save-dev sharp
 *   node scripts/optimize-images.js
 *   npm uninstall sharp
 *
 * Originals are never deleted. Each source keeps its .png next to the new
 * .webp so nothing breaks if a reference is missed, and the report at the end
 * says exactly how many bytes were saved.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IMAGES = path.join(root, 'public', 'images');

/** Only bother with files big enough to matter. */
const MIN_BYTES = 150 * 1024;

/** Display widths, largest first. A team avatar is never shown above 480px. */
const PROFILE = {
  team:  { widths: [480, 240], quality: 82 },
  wide:  { widths: [1280, 720], quality: 80 },
  logo:  { widths: [320], quality: 90 },
};

const classify = (name) => {
  const n = name.toLowerCase();
  if (n.includes('logo')) return 'logo';
  if (n.includes('about') || n.includes('hero') || n.includes('banner')) return 'wide';
  return 'team';
};

const human = (b) => (b < 1048576 ? `${Math.round(b / 1024)} KB` : `${(b / 1048576).toFixed(2)} MB`);

let sharp;
try {
  ({ default: sharp } = await import('sharp'));
} catch {
  console.error(`
sharp is not installed, so nothing was converted.

  npm install --save-dev sharp
  node scripts/optimize-images.js
  npm uninstall sharp          # optional — it is only needed for this step
`);
  process.exit(1);
}

if (!fs.existsSync(IMAGES)) {
  console.error(`No image directory at ${IMAGES}`);
  process.exit(1);
}

const files = fs.readdirSync(IMAGES).filter((f) => /\.(png|jpe?g)$/i.test(f));

let before = 0;
let after = 0;
const rows = [];

for (const file of files) {
  const full = path.join(IMAGES, file);
  const size = fs.statSync(full).size;
  if (size < MIN_BYTES) continue;

  const base = file.replace(/\.(png|jpe?g)$/i, '');
  const profile = PROFILE[classify(file)];
  const meta = await sharp(full).metadata();

  let produced = 0;
  for (const width of profile.widths) {
    // Never upscale — a 300px source resized to 480 is just a bigger blur.
    if (meta.width && width > meta.width) continue;
    const isPrimary = width === profile.widths[0];
    const target = path.join(IMAGES, `${base}${isPrimary ? '' : `@${width}`}.webp`);
    await sharp(full)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: profile.quality, effort: 5 })
      .toFile(target);
    produced += fs.statSync(target).size;
  }

  if (!produced) continue;
  before += size;
  after += produced;
  rows.push({ file, from: size, to: produced });
}

rows.sort((a, b) => (b.from - b.to) - (a.from - a.to));

console.log('\nFILE                                    BEFORE      AFTER     SAVED');
console.log('---------------------------------------------------------------------');
for (const r of rows) {
  console.log(
    `${r.file.slice(0, 38).padEnd(38)} ${human(r.from).padStart(9)} ${human(r.to).padStart(10)} ${human(r.from - r.to).padStart(9)}`
  );
}
console.log('---------------------------------------------------------------------');
console.log(
  `${String(rows.length + ' files').padEnd(38)} ${human(before).padStart(9)} ${human(after).padStart(10)} ${human(before - after).padStart(9)}`
);
console.log(`\n${((1 - after / before) * 100).toFixed(0)}% smaller. Originals kept — update the references, then delete the PNGs.\n`);
