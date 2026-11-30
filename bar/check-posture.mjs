/* Run The Bar is served and unlisted until the owner launches it.
 *
 *   node bar/check-posture.mjs
 *
 * Anyone handed runthe.gg/bar can play it. Nothing on the site points at it
 * and nothing invites a crawler in. This holds the facts that keep it that
 * way: noindexed, no ad tag, not in the sitemap, linked from no page and
 * named in no file outside its own folders, not in games.json and not on the
 * newsletter's list.
 *
 * LAUNCHING IT IS A DELIBERATE EDIT TO THIS FILE, made by the owner's
 * launch commit: flip INDEXED and LINKED, add the home page tile and the
 * sitemap entry, take the noindex off, and put it on
 * scripts/newsletter/games.json. It runs on every PR with no path filter: a
 * link added anywhere on the site is what would launch it.
 *
 * The bare word "bar" is everywhere (progress bars, the arcade's nav bar),
 * so this looks for the game's name, a link to /bar, and its code folders. */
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

const page = read('bar/index.html');
const noindex = /name=["']robots["'][^>]*noindex/i.test(page);
if (!INDEXED && !noindex) problems.push('bar/index.html is not noindexed.');
if (INDEXED && noindex) problems.push('bar/index.html is noindexed, but INDEXED is true.');
if (!INDEXED && /googlesyndication|adsbygoogle/.test(page)) problems.push('bar/index.html carries an ad tag before launch.');

const LINK = /(["'(=\s>])\/bar(\/|["'#?)\s<]|$)|runthe\.gg\/bar\b/m;
const inSitemap = LINK.test(read('sitemap.xml'));
if (!INDEXED && inSitemap) problems.push('sitemap.xml lists /bar before launch.');
if (INDEXED && !inSitemap) problems.push('INDEXED is true and sitemap.xml does not list /bar.');

/* Named or linked from nowhere: every page, script and data file outside the
   game's own folder. Skipped on purpose: the game, CI workflows, the
   migrations, and the shared checks that list its files. */
/* case matters: "overrun the bar" is a comment in the arcade */
const NAMES = [/\bRun The Bar\b/, LINK, /functions\/_bar|api\/bar\b/];
const SKIP_DIRS = new Set(['.git', 'node_modules', '.github', 'supabase', 'docs']);
const SKIP_PATHS = new Set(['bar', 'functions/_bar', 'functions/api/bar']);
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
const linkers = walk('.').filter((p) => { const s = read(p); return NAMES.some(n => n.test(s)); });
if (!LINKED && linkers.length) problems.push('named or linked before launch in: ' + linkers.join(', ') + '.');
if (LINKED && !linkers.includes('index.html')) problems.push('LINKED is true and the home page does not link /bar.');

for (const f of ['index.html', 'games.json', 'arcade/index.html', 'arcade/nav.js', 'robots.txt', 'scripts/newsletter/games.json', 'manifest.json']) {
  if (!exists(f)) continue;
  const s = read(f);
  if (!LINKED && (LINK.test(s) || /\bRun The Bar\b/.test(s))) problems.push(f + ' lists Run The Bar before launch.');
}
if (!/^\/functions\/\*\s+\/404\.html\s+404\s*$/m.test(read('_redirects'))) problems.push('_redirects no longer 404s /functions/*');

if (problems.length) {
  console.error('Run The Bar posture: ' + problems.length + ' problem(s)\n');
  for (const p of problems) console.error('  ' + p);
  console.error('\nIf one of these is now intentional, change INDEXED or LINKED in this file in the same commit.');
  process.exit(1);
}
console.log('Run The Bar posture: ' + (INDEXED ? 'indexed' : 'noindexed, no ad tag, not in the sitemap') + ', ' + (LINKED ? 'linked' : 'linked from nowhere, not on the newsletter list') + '.');
