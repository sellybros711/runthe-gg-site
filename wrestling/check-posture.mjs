/* Run The Ropes is served and unlisted until the owner puts it live.
 *
 *   node wrestling/check-posture.mjs
 *
 * Anyone handed runthe.gg/wrestling can play it. Nothing on the site points
 * at it and nothing invites a crawler in. This holds the facts that keep it
 * that way: both pages noindexed (the game and the old /Wrestling/ redirect),
 * no ad tag, not in the sitemap, linked from no page or script outside its
 * own folder, and not on the newsletter's list of games.
 *
 * It is the posture 4th and What and Shut The Door use (their own posture
 * checks have the same shape), so a launch reads the same way for every game.
 *
 * LAUNCHING IT IS A DELIBERATE EDIT TO THIS FILE, in the same commit as the
 * launch: flip INDEXED and LINKED, add the home page tile and the sitemap
 * entry, take the noindex off, and put it on scripts/newsletter/games.json.
 * The prepared commit is in the knowledge base, games/wrestling/wrestling-launch.md.
 * It runs on every PR with no path filter: a link added anywhere on the site
 * is what would launch it, and a filter on wrestling/** would never see it.
 */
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

const NAME = 'wrestling';
const problems = [];
if (LINKED && !INDEXED) problems.push('LINKED without INDEXED: a page the site sends visitors to while telling crawlers to stay away.');

const noindexed = (s) => /name=["']robots["'][^>]*noindex/i.test(s);
for (const p of [NAME + '/index.html', NAME + '/booking/index.html', NAME + '/how-to-play.html']) {
  if (!exists(p)) continue;
  const page = read(p);
  if (!INDEXED && !noindexed(page)) problems.push(p + ' is not noindexed.');
  if (INDEXED && p !== NAME + '/booking/index.html' && noindexed(page)) problems.push(p + ' is noindexed, but INDEXED is true.');
  if (!INDEXED && page.includes('pagead2.googlesyndication.com')) problems.push(p + ' carries the AdSense tag before launch.');
}
// the capitalised path only ever redirects, and never asks to be indexed
if (exists('Wrestling/index.html') && !noindexed(read('Wrestling/index.html'))) problems.push('Wrestling/index.html (the redirect) is not noindexed.');

const inSitemap = /\/wrestling\b/i.test(read('sitemap.xml'));
if (!INDEXED && inSitemap) problems.push('sitemap.xml lists /wrestling before launch.');
if (INDEXED && !inSitemap) problems.push('INDEXED is true and sitemap.xml does not list /wrestling/.');

/* Linked from nowhere. A link is an href, a src or a quoted path, not a word
   in a comment: other games' notes mention the wrestling game, and that is
   not a way in. The checks that name it on purpose are skipped. */
const LINK = /(?:href|src|action)\s*=\s*["']?(?:https?:\/\/runthe\.gg)?\/wrestling\b|["'`](?:https?:\/\/runthe\.gg)?\/wrestling\/?["'`?#]/i;
const SKIP_DIRS = new Set(['.git', 'node_modules', NAME, 'Wrestling', '.github', 'supabase', 'docs']);
const SKIP_FILES = new Set(['scripts/check-dashes.mjs', 'scripts/check-copy.mjs', 'scripts/check-contrast.mjs',
  'scripts/check-cachebust.mjs', 'scripts/cachebust.json', 'scripts/qa/suites.json', 'scripts/qa/live.mjs']);
function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (e.name.startsWith('.') && e.name !== '.claude') continue;
    if (SKIP_DIRS.has(e.name)) continue;
    const p = dir === '.' ? e.name : path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (/\.(html|js|mjs|json|xml|txt)$/.test(e.name) && !SKIP_FILES.has(p)) out.push(p);
  }
  return out;
}
const linkers = walk('.').filter((p) => LINK.test(read(p)));
const homeLinks = linkers.includes('index.html');
if (!LINKED && linkers.length) problems.push('linked before launch from: ' + linkers.join(', ') + '.');
if (LINKED && !homeLinks) problems.push('LINKED is true and the home page does not link /wrestling/.');

/* The newsletter list takes a game the day it goes on the home page. */
if (exists('scripts/newsletter/games.json')) {
  const onList = /wrestling|Run The Ropes/i.test(read('scripts/newsletter/games.json'));
  if (!LINKED && onList) problems.push('scripts/newsletter/games.json lists Run The Ropes before it is on the home page.');
  if (LINKED && !onList) problems.push('LINKED is true and scripts/newsletter/games.json does not list Run The Ropes.');
}

if (problems.length) {
  console.error('Run The Ropes posture: ' + problems.length + ' problem(s)\n');
  for (const p of problems) console.error('  ' + p);
  console.error('\nIf one of these is now intentional, change INDEXED or LINKED in this file in the same commit.');
  process.exit(1);
}
console.log('Run The Ropes posture: ' + (INDEXED ? 'indexed' : 'noindexed, no ad tag, not in the sitemap') + ', ' + (LINKED ? 'linked' : 'linked from nowhere, not on the newsletter list') + '.');
