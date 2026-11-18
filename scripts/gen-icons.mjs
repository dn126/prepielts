// Generates favicon + PWA icons from public/logo.svg.
// Usage: npm run icons
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public');
const out = path.join(pub, 'icons');
await mkdir(out, { recursive: true });

const logo = await readFile(path.join(pub, 'logo.svg'), 'utf8');

// Maskable: full-bleed square background, glyph scaled into the 80 % safe zone.
const inner = logo
  .replace(/^<svg[^>]*>/, '')
  .replace(/<\/svg>\s*$/, '')
  .replace(/<rect width="512" height="512" rx="116" fill="#1D4ED8"\/>/, '');
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#1D4ED8"/><g transform="translate(256 256) scale(0.86) translate(-256 -256)">${inner}</g></svg>`;
await writeFile(path.join(out, 'maskable.svg'), maskable);

const png = (svg, size) =>
  sharp(Buffer.from(svg), { density: Math.max(72, (72 * size) / 512 * 4) })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toBuffer();

const targets = [
  ['pwa-192.png', logo, 192],
  ['pwa-512.png', logo, 512],
  ['maskable-512.png', maskable, 512],
  ['maskable-192.png', maskable, 192],
  ['apple-touch-icon-180.png', maskable, 180], // iOS rounds corners itself
  ['favicon-32.png', logo, 32],
];
for (const [name, svg, size] of targets) {
  await writeFile(path.join(out, name), await png(svg, size));
}

// favicon.ico with embedded PNGs (16, 32, 48)
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((s) => png(logo, s)));
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = 6 + 16 * sizes.length;
const dir = sizes.map((s, i) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(s, 0);
  e.writeUInt8(s, 1);
  e.writeUInt8(0, 2);
  e.writeUInt8(0, 3);
  e.writeUInt16LE(1, 4);
  e.writeUInt16LE(32, 6);
  e.writeUInt32LE(images[i].length, 8);
  e.writeUInt32LE(offset, 12);
  offset += images[i].length;
  return e;
});
await writeFile(path.join(pub, 'favicon.ico'), Buffer.concat([header, ...dir, ...images]));
await writeFile(path.join(pub, 'favicon.svg'), logo);

console.log('Icons written to public/icons and public/favicon.*');
