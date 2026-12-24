/* Floor General is served and unlisted until the owner launches it.
 *
 *   node floor-general/check-posture.mjs
 *
 * Anyone handed runthe.gg/floor-general can play it. Nothing on the site points
 * at it and nothing invites a crawler in. This holds the facts that keep it
 * that way: noindexed, no ad tag, not in the sitemap, linked from no page and
 * named in no file outside its own folder, not in games.json and not on the
 * newsletter's list. It is the other unlisted games' posture check, for this one.
 *
 * LAUNCHING IT IS A DELIBERATE EDIT TO THIS FILE, made by the owner's launch
 * commit: flip INDEXED and LINKED, add the home page tile and the sitemap entry,
 * take the noindex off, and put it on scripts/newsletter/games.json. It runs on
 * every PR with no path filter: a link added anywhere on the site is what would
 * launch it.
 *
 * "Floor general" in lower case is a player type in Run The Floor and stays
 * one, so this looks for the game's own spelling and a link to its folder. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(ROOT, p));

/* THE TWO DECLARATIONS. Both false until the owner launches it. */
const INDEXED = false;
const LINKED = false;

const problems = [];
if (LINKED && !INDEXED) problems.push('LINKED without INDEXED: a page the site sends visitors to while telling crawlers to stay away.');

for (const e of fs.readdirSync(HERE).filter((f) => f.endsWith('.html'))) {
  const page = read('floor-general/' + e);
  const noindex = /name=["']robots["'][^>]*noindex/i.test(page);
  if (!INDEXED && !noindex) problems.push(`floor-general/${e} is not noindexed.`);
  if (INDEXED && noindex && e === 'index.html') problems.push('floor-general/index.html is noindexed, but INDEXED is true.');
  if (!INDEXED && /googlesyndication|adsbygoogle/.test(page)) problems.push(`floor-general/${e} carries an ad tag before launch.`);
}
if (!exists('floor-general/index.html')) problems.push('floor-general/index.html is gone, so this check held nothing.');

const LINK = /(["'(=\s>])\/floor-general(\/|["'#?)\s<]|$)|runthe\.gg\/floor-general\b/m;
const inSitemap = LINK.test(read('sitemap.xml'));
if (!INDEXED && inSitemap) problems.push('sitemap.xml lists /floor-general before launch.');
if (INDEXED && !inSitemap) problems.push('INDEXED is true and sitemap.xml does not list /floor-general.');

/* Named or linked from nowhere: every page, script and data file outside the
   game's own folders. Skipped on purpose: the game, its server code, CI
   workflows, the migrations, and the shared checks that list its files. */
const NAMES = [/\bFloor General\b/, LINK, /(["'(]|\.\.\/)floor-general\//];
const SKIP_DIRS = new Set(['.git', 'node_modules', '.github', 'supabase', 'docs']);
const SKIP_PATHS = new Set(['floor-general', 'functions/_floor-general', 'functions/api/floor-general']);
const SKIP_FILES = new Set(['scripts/check-dashes.mjs', 'scripts/check-copy.mjs', 'scripts/cachebust.json']);
function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (e.name.startsWith('.') && e.name !== '.claude') continue;
    const p = dir === '.' ? e.name : dir + '/' + e.name;
    if (SKIP_DIRS.has(e.name) || SKIP_PATHS.has(p)) continue;
    if (e.isDirectory()) out.push(...walk(p));
    else if (/\.(html|js|mjs|json|xml|txt|md|webmanifest)$/.test(e.name) && !SKIP_FILES.has(p) && fs.statSync(path.join(ROOT, p)).size < 4e6) out.push(p);
  }
  return out;
}
const linkers = walk('.').filter((p) => { const s = read(p); return NAMES.some((n) => n.test(s)); });
if (!LINKED && linkers.length) problems.push('named or linked before launch in: ' + linkers.join(', ') + '.');
if (LINKED && !linkers.includes('index.html')) problems.push('LINKED is true and the home page does not link /floor-general.');

for (const f of ['index.html', 'games.json', 'arcade/index.html', 'arcade/nav.js', 'robots.txt', 'scripts/newsletter/games.json', 'manifest.json']) {
  if (!exists(f)) continue;
  const s = read(f);
  if (!LINKED && (LINK.test(s) || /\bFloor General\b/.test(s))) problems.push(f + ' lists Floor General before launch.');
}

/* The server code is never served as files, the one route answers no page, and
   who is asking comes from the session. */
if (!/^\/functions\/\*\s+\/404\.html\s+404\s*$/m.test(read('_redirects'))) problems.push('_redirects no longer 404s /functions/*');
const fn = read('functions/api/floor-general/[[path]].js');
if (!/verifyAccount\(/.test(fn)) problems.push('the score route must resolve the account from the session, never from the body');
if (/text\/html/.test(fn) || !/noindex/.test(fn)) problems.push('the score route must answer data only, and tell a crawler to leave it');

if (problems.length) {
  console.error('Floor General posture: ' + problems.length + ' problem(s)\n');
  for (const p of problems) console.error('  ' + p);
  console.error('\nIf one of these is now intentional, change INDEXED or LINKED in this file in the same commit.');
  process.exit(1);
}
console.log('Floor General posture: ' + (INDEXED ? 'indexed' : 'noindexed, no ad tag, not in the sitemap') + ', ' + (LINKED ? 'linked' : 'linked from nowhere, not on the newsletter list') + '.');
