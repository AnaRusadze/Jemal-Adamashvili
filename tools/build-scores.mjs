// Adds a sheet-music book to the site: converts a PDF and/or page images (TIFF, JPG, PNG)
// into light WebP page images and registers the book in data/scores.js.
//
// Usage (from the tools/ folder, after `npm install`):
//
//   npm run scores -- <inputs…> --id <short-name> --cat <children|chant> --ka "<Georgian title>" --en "<English title>"
//
// Inputs are used in the order given: PDF files (all their pages), image files, or folders
// (their images in natural name order: "2" before "10"). Mixing is fine, e.g. a foreword PDF + scans.
// For exact order, list the image files one by one or use --list <file> with one path per line.
//
// Optional: --meta-ka "…"  --meta-en "…"  (subtitle line)   --source <link to the original>
//
// Example:
//   npm run scores -- ../chants.pdf --id chants-1 --cat chant --ka "საგალობლები" --en "Sacred Chants"
//
// Running it again with the same --id replaces that book's pages; titles you edited by hand
// in data/scores.js are kept unless you pass new ones.

import { readFile, writeFile, mkdir, readdir, unlink } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const manifest = path.join(root, 'data', 'scores.js');
const CATS = ['children', 'chant'];
const TARGET_HEIGHT = 1600; // px; sharp enough to read notes, small enough to load fast
const QUALITY = 72;

// ── arguments ──
const args = process.argv.slice(2);
const opt = {};
const files = [];
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[++i];
  else files.push(args[i]);
}
if (opt.list) files.push(...(await readFile(opt.list, 'utf8')).split('\n').map((l) => l.trim()).filter(Boolean));
if (!files[0] || !opt.id) {
  console.error('Usage: npm run scores -- <file.pdf> --id <short-name> --cat <children|chant> --ka "<title>" --en "<title>"');
  process.exit(1);
}
if (!/^[a-z0-9-]+$/.test(opt.id)) {
  console.error('--id may only contain lowercase latin letters, digits and dashes, e.g. chants-1');
  process.exit(1);
}
if (opt.cat && !CATS.includes(opt.cat)) {
  console.error(`--cat must be one of: ${CATS.join(', ')}`);
  process.exit(1);
}

// ── existing manifest ──
async function loadBooks() {
  if (!existsSync(manifest)) return [];
  const text = await readFile(manifest, 'utf8');
  const json = text.slice(text.indexOf('=') + 1).trim().replace(/;\s*$/, '');
  const data = JSON.parse(json);
  return data && Array.isArray(data.books) ? data.books : [];
}
const books = await loadBooks();
const old = books.find((b) => b.id === opt.id) || {};
const book = {
  id: opt.id,
  cat: opt.cat || old.cat || 'children',
  title: { ka: opt.ka ?? old.title?.ka ?? opt.id, en: opt.en ?? old.title?.en ?? opt.id },
  meta: { ka: opt['meta-ka'] ?? old.meta?.ka ?? '', en: opt['meta-en'] ?? old.meta?.en ?? '' },
  source: opt.source ?? old.source ?? '',
  pages: [],
};

// ── render pages ──
const IMG = /\.(tiff?|jpe?g|png|webp)$/i;
const natural = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const inputs = [];
for (const f of files) {
  const p = path.resolve(process.cwd(), f);
  if (statSync(p).isDirectory()) {
    for (const name of (await readdir(p)).filter((n) => IMG.test(n)).sort(natural.compare)) inputs.push(path.join(p, name));
  } else inputs.push(p);
}

const outDir = path.join(root, 'assets', 'scores', book.id);
await mkdir(outDir, { recursive: true });
for (const f of await readdir(outDir)) if (/^page-\d+\.webp$/.test(f)) await unlink(path.join(outDir, f));

let totalBytes = 0;
async function addPage(pngOrImage) {
  const n = book.pages.length + 1;
  const file = `page-${String(n).padStart(3, '0')}.webp`;
  const { data, info } = await sharp(pngOrImage)
    .resize({ height: TARGET_HEIGHT, withoutEnlargement: false })
    .flatten({ background: '#ffffff' })
    .webp({ quality: QUALITY })
    .toBuffer({ resolveWithObject: true });
  await writeFile(path.join(outDir, file), data);
  totalBytes += data.length;
  book.pages.push({ src: `assets/scores/${book.id}/${file}`, w: info.width, h: info.height });
  process.stdout.write(`\r  page ${n}  (${(totalBytes / 1e6).toFixed(1)} MB)`);
}

const pdfjsDir = path.dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json'));
console.log(`Book "${book.id}" (${book.cat}) from ${inputs.length} input file(s)`);
for (const input of inputs) {
  if (IMG.test(input)) { await addPage(input); continue; }
  if (!/\.pdf$/i.test(input)) { console.warn(`\n  skipped (not a PDF or image): ${input}`); continue; }
  const pdf = await getDocument({
    data: new Uint8Array(await readFile(input)),
    isEvalSupported: false,
    standardFontDataUrl: path.join(pdfjsDir, 'standard_fonts') + path.sep,
    cMapUrl: path.join(pdfjsDir, 'cmaps') + path.sep,
    cMapPacked: true,
  }).promise;
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: TARGET_HEIGHT / base.height });
    // Use pdf.js's own canvas factory so its Path2D/canvas classes match.
    const { canvas, context: ctx } = pdf.canvasFactory.create(Math.round(viewport.width), Math.round(viewport.height));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    await addPage(await canvas.encode('png'));
    page.cleanup();
  }
}

// ── save manifest ──
const i = books.findIndex((b) => b.id === book.id);
if (i >= 0) books[i] = book;
else books.push(book);
await writeFile(
  manifest,
  '// Sheet-music books. Written by tools/build-scores.mjs; titles, meta and source may be edited by hand.\n' +
    '// cat: "children" (საბავშვო) | "chant" (საგალობლები). Books appear in this order.\n' +
    'window.SCORES = ' + JSON.stringify({ books }, null, 2) + ';\n',
);
console.log(`\nDone: ${book.pages.length} pages, ${(totalBytes / 1e6).toFixed(1)} MB → data/scores.js`);
