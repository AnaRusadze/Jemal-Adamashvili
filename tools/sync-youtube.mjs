// Adds new uploads from the YouTube channel to data/videos.js.
// Reads the channel's public RSS feed (latest 15 videos, no API key needed) and inserts every
// video that is not yet in the list at the top, newest first. Existing entries are never changed,
// so titles, categories and "featured" set by hand are kept.
//
// Usage:  node tools/sync-youtube.mjs            (writes data/videos.js if something is new)
//         node tools/sync-youtube.mjs --dry-run  (only prints what it would add)
// No npm install needed (Node 18+). Runs daily in .github/workflows/sync-youtube.yml.

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CHANNEL_ID = 'UCymmkDLfT9LD6d6h7gLNCHA';
const FEED = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, 'data', 'videos.js');
const dryRun = process.argv.includes('--dry-run');

const decode = (s) =>
  s.replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const quote = (s) => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";

// "ჯემალ ადამაშვილი - ჭრელი ბურთი/Colorful ball (საბავშვო სიმღერა)" →
// { ka: 'ჭრელი ბურთი', en: 'Colorful ball', cat: 'children' }
function describe(raw) {
  let t = raw.replace(/^\s*(ჯემალ\s+ადამაშვილი|jemal\s+adamashvili)\s*[-–—:]\s*/i, '').trim();
  const lower = t.toLowerCase();
  const cat = /დოკუმენტური|documentary/.test(lower) ? 'film' : /საბავშვო|children/.test(lower) ? 'children' : 'estrada';
  t = t.replace(/\s*\(საბავშვო სიმღერა\)\s*/g, ' ').trim();
  let ka = t, en = t;
  const m = t.match(/^(.*?[Ⴀ-ჿ].*?)\s*\/\s*([A-Za-z].*)$/); // "Georgian/English"
  if (m) { ka = m[1].trim(); en = m[2].trim(); }
  else {
    const p = t.match(/^(.*?[Ⴀ-ჿ].*?)\s*\(([A-Za-z][^)]*)\)\s*$/); // "Georgian (English)"
    if (p) { ka = p[1].trim(); en = p[2].trim(); }
  }
  return { ka, en, cat };
}

const res = await fetch(FEED, { headers: { 'user-agent': 'Mozilla/5.0 (site video sync)' } });
if (!res.ok) throw new Error(`Feed request failed: HTTP ${res.status}`);
const xml = await res.text();
const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
  id: (e.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/) || [])[1],
  title: decode((e.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || ''),
  published: (e.match(/<published>(.*?)<\/published>/) || [])[1] || '',
})).filter((e) => e.id);
if (!entries.length) throw new Error('Feed had no videos — YouTube may have changed the format.');

const source = await readFile(file, 'utf8');
const known = new Set([...source.matchAll(/id:\s*'([\w-]{11})'/g)].map((m) => m[1]));
const fresh = entries.filter((e) => !known.has(e.id)).sort((a, b) => b.published.localeCompare(a.published));

console.log(`Feed: ${entries.length} videos, ${fresh.length} new.`);
if (!fresh.length) process.exit(0);

const lines = fresh.map((e) => {
  const d = describe(e.title);
  console.log(`  + ${e.id}  [${d.cat}]  ${d.ka}`);
  return `    { id: '${e.id}', cat: '${d.cat}', ka: ${quote(d.ka)}, en: ${quote(d.en)} }, // added automatically ${e.published.slice(0, 10)}`;
});

const anchor = source.indexOf('items: [');
if (anchor < 0) throw new Error('Could not find "items: [" in data/videos.js');
const at = source.indexOf('\n', anchor) + 1;
const updated = source.slice(0, at) + lines.join('\n') + '\n' + source.slice(at);

if (dryRun) console.log('(dry run — nothing written)');
else {
  await writeFile(file, updated);
  console.log('Updated data/videos.js');
}
