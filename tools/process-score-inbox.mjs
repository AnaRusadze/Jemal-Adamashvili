// Turns sheet-music uploads from /admin ("ნოტების ატვირთვა · Upload sheet music") into books.
//
// Each upload is a request file scores-inbox/<id>.json with the book's details and a list of
// uploaded files (PDF, ZIP of page images, or single images) in scores-inbox/files/.
// For every request this script:
//   1. unpacks ZIPs (ignoring __MACOSX and hidden files) and puts all pages in order:
//      files in the order listed; images inside a ZIP in natural name order ("2" before "10"),
//   2. runs tools/build-scores.mjs (WebP pages in assets/scores/<id>/, entry in data/scores.json),
//   3. deletes the request and its uploaded files.
// A request whose id matches an existing book replaces that book's pages; empty titles keep the old ones.
//
// Run by .github/workflows/process-scores.yml, or locally:  node tools/process-score-inbox.mjs
// Needs `npm ci` in tools/ and the `unzip` command.

import { readFile, readdir, rm, mkdtemp, writeFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const inbox = path.join(root, 'scores-inbox');
// Shelf ids, as set in /admin → Sheet music → Page texts & shelves.
const CATS = JSON.parse(readFileSync(path.join(root, 'data', 'content', 'scores.json'), 'utf8')).shelves.map((s) => s.id);
const PAGE = /\.(pdf|tiff?|jpe?g|png|webp)$/i;
const natural = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

// "/scores-inbox/files/a.pdf" (as the editor stores it) → absolute path inside the repo.
function repoPath(p) {
  const abs = path.resolve(root, String(p).replace(/^\/+/, ''));
  if (!abs.startsWith(root + path.sep)) throw new Error(`Path outside the repository: ${p}`);
  return abs;
}

// All page files under a folder, natural order by their path inside the ZIP.
async function pagesIn(dir, base = dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === '__MACOSX') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await pagesIn(full, base)));
    else if (PAGE.test(entry.name)) out.push(full);
  }
  if (dir === base) out.sort((a, b) => natural.compare(path.relative(base, a), path.relative(base, b)));
  return out;
}

async function processRequest(file) {
  const req = JSON.parse(await readFile(file, 'utf8'));
  const id = String(req.id || path.basename(file, '.json')).trim();
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`id "${id}" may only contain a-z, 0-9 and -`);
  if (req.cat && !CATS.includes(req.cat)) throw new Error(`cat must be one of ${CATS.join(', ')}`);
  const uploads = [].concat(req.files || []).filter(Boolean);
  if (!uploads.length) throw new Error('No files were uploaded');

  const tmp = await mkdtemp(path.join(os.tmpdir(), `score-${id}-`));
  const pages = [];
  const uploadPaths = uploads.map(repoPath);
  for (const p of uploadPaths) {
    if (!existsSync(p)) throw new Error(`Uploaded file not found: ${path.relative(root, p)}`);
    if (/\.zip$/i.test(p)) {
      const dest = await mkdtemp(path.join(tmp, 'zip-'));
      execFileSync('unzip', ['-qq', '-o', p, '-d', dest], { stdio: 'inherit' });
      const found = await pagesIn(dest);
      if (!found.length) throw new Error(`${path.basename(p)} contains no PDF or image files`);
      pages.push(...found);
    } else if (PAGE.test(p)) pages.push(p);
    else throw new Error(`Unsupported file type: ${path.basename(p)} (use PDF, ZIP, JPG, PNG, TIFF or WebP)`);
  }

  const list = path.join(tmp, 'pages.txt');
  await writeFile(list, pages.join('\n') + '\n');
  const args = [path.join(here, 'build-scores.mjs'), '--list', list, '--id', id];
  const add = (flag, v) => { if (v != null && String(v).trim()) args.push(flag, String(v).trim()); };
  add('--cat', req.cat);
  add('--ka', req.title?.ka);
  // No English title for a new book: show the Georgian one instead of the id.
  const exists = JSON.parse(await readFile(path.join(root, 'data', 'scores.json'), 'utf8')).books.some((b) => b.id === id);
  add('--en', req.title?.en || (exists ? '' : req.title?.ka));
  add('--meta-ka', req.meta?.ka);
  add('--meta-en', req.meta?.en);
  add('--source', req.source);

  console.log(`\n▶ ${id}: ${pages.length} page source(s) from ${uploads.length} upload(s)`);
  execFileSync(process.execPath, args, { stdio: 'inherit', cwd: here });

  // Done: remove the request, its uploads and the temporary folder.
  for (const p of uploadPaths) await rm(p, { force: true });
  await rm(file, { force: true });
  await rm(tmp, { recursive: true, force: true });
  return id;
}

if (!existsSync(inbox)) {
  console.log('No scores-inbox folder: nothing to do.');
  process.exit(0);
}
const requests = (await readdir(inbox)).filter((n) => n.endsWith('.json')).map((n) => path.join(inbox, n));
if (!requests.length) {
  console.log('No uploads waiting.');
  process.exit(0);
}

const done = [];
const failed = [];
for (const r of requests) {
  try {
    done.push(await processRequest(r));
  } catch (err) {
    console.error(`\n✗ ${path.basename(r)}: ${err.message}`);
    failed.push(`${path.basename(r)}: ${err.message}`);
  }
}

// Remove leftover uploads no request points to any more (e.g. a request deleted in /admin).
const filesDir = path.join(inbox, 'files');
if (existsSync(filesDir) && !failed.length) {
  const left = (await readdir(inbox)).filter((n) => n.endsWith('.json'));
  if (!left.length) {
    for (const n of await readdir(filesDir)) if (!n.startsWith('.')) await rm(path.join(filesDir, n), { force: true });
  }
}

const summary = [
  done.length ? `Added/updated: ${done.join(', ')}` : '',
  failed.length ? `Failed (left in scores-inbox, fix and re-run):\n- ${failed.join('\n- ')}` : '',
].filter(Boolean).join('\n\n');
console.log('\n' + summary);
if (process.env.GITHUB_STEP_SUMMARY) await writeFile(process.env.GITHUB_STEP_SUMMARY, summary + '\n', { flag: 'a' });
if (process.env.GITHUB_OUTPUT && done.length) {
  await writeFile(process.env.GITHUB_OUTPUT, `books=${done.join(', ')}\n`, { flag: 'a' });
}
if (failed.length) process.exitCode = 1;
