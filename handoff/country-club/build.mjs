/* Builds the Run The Tour country club home picture with the game's own renderer.
 *
 *   node build.mjs                 (needs the site served, default http://localhost:8097)
 *   HOST=http://localhost:8099 node build.mjs
 *   node build.mjs d | p            only the desktop or the phone picture (layers.json is written only by a full build)
 *   node build.mjs worlds pirate candy   the shared base and these worlds' mini golf overlays, into worlds/
 *
 * It opens /golf/ headless, evaluates a copy of golf/putt/trail.js that also hands out its builders
 * (BUILD, KIT, box, gable, mats...), loads scene.js (the club laid out as one trail scene), renders it
 * with RTT_PUTT_3D (fine, with the console fx pass), then grades it to golden hour, paints the sky,
 * the glows and the string lights, and writes every file into this folder. Nothing in the repo is changed.
 */
import { execSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const HOST = process.env.HOST || 'http://localhost:8097';
const root = execSync('npm root -g').toString().trim();
const { chromium } = await import(join(root, 'playwright/index.mjs'));

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 1280, height: 800 } });
pg.on('console', m => { const t = m.text(); if (/^\[club\]/.test(t)) console.log(t); });
pg.on('pageerror', e => console.log('[pageerror]', e.message));
await pg.route(/supabase|googlesyndication|google-analytics|googletagmanager|doubleclick/, r => r.abort());
await pg.goto(HOST + '/golf/', { waitUntil: 'load' });
await pg.waitForFunction(() => window.RTT_PUTT_3D && window.RTT_PUTT && window.PXHD && window.RTT_PUTT_LAND && window.RTT_PUTT_TRAIL, null, { timeout: 90000 });
// trail.js again, with its builders handed out under another name (the live RTT_PUTT_TRAIL is left alone)
await pg.evaluate(async () => {
  let src = await (await fetch('/golf/putt/trail.js', { cache: 'no-store' })).text();
  const at = src.lastIndexOf('window.RTT_PUTT_TRAIL = {');
  if (at < 0) throw new Error('trail.js export not found');
  src = src.slice(0, at) + 'window.__CT = { BUILD:BUILD, KIT:KIT, kitOf:kitOf, box:box, gable:gable, hash:hash, vn:vn, fbm:fbm, mats:mats, bushAt:bushAt, rockAt:rockAt, TREEH:TREEH, LMSIZE:LMSIZE, GH:GH, ELEV:ELEV };\n'
    + src.slice(at).replace('window.RTT_PUTT_TRAIL = {', 'window.__CT_TRAIL = {');
  (0, eval)(src);
  if (!window.__CT) throw new Error('builders not exported');
});
/* hole3d.js again, with one change: in a fine picture a voxel is never smaller than SVMIN feet. The game paints its fine
   trails at 1/16 ft a pixel, where its cap (0.7 of a pixel) is 0.044 ft; this picture is painted finer than that, and
   without the floor the voxel count grows with the cube of the zoom. With it every solid keeps the game's own voxel size. */
await pg.evaluate(async () => {
  let src = await (await fetch('/golf/putt/hole3d.js', { cache: 'no-store' })).text();
  const a = 'if (FINE && sv > ART * 0.7) sv = ART * 0.7;', n = src.split(a).length - 1;
  if (n !== 2) throw new Error('hole3d.js voxel cap not found (' + n + ')');
  src = src.split(a).join('if (FINE && sv > Math.max(ART * 0.7, window.__SVMIN || 0)) sv = Math.max(ART * 0.7, window.__SVMIN || 0);');
  window.__SVMIN = 0.044;
  (0, eval)(src);
});
await pg.addScriptTag({ path: join(HERE, 'scene.js') });
const t0 = Date.now();
const args = process.argv.slice(2);
// d or p: one picture while iterating. worlds <theme...>: the shared base and each world's mini golf overlay (worlds/)
const ONLY = args[0] === 'worlds' ? { worlds: args.slice(1).length ? args.slice(1) : ['clubhouse', 'pirate', 'candy'] } : (args[0] || '');
const out = await pg.evaluate(o => window.CLUB.build(o), ONLY);
console.log('rendered in', ((Date.now() - t0) / 1000).toFixed(1), 's');
mkdirSync(join(HERE, 'worlds'), { recursive: true });
const save = (name, url) => { writeFileSync(join(HERE, name), Buffer.from(url.split(',')[1], 'base64')); console.log(name); };
for (const [name, url] of Object.entries(out.files)) save(name, url);
if (ONLY && ONLY.worlds){ writeFileSync(join(HERE, 'worlds/layers.json'), JSON.stringify(out.layers, null, 2) + '\n'); console.log('worlds/layers.json'); }
else if (!ONLY){ writeFileSync(join(HERE, 'layers.json'), JSON.stringify(out.layers, null, 2) + '\n'); console.log('layers.json'); }
else console.log(JSON.stringify(out.layers));
await b.close();
