/* Paints Run The Course's world art with the Putt Putt renderer (golf/putt/hole3d.js, the one that paints the country
 * club the Golf UI Agent handed over, 2026-12-22). Nothing in golf/ is changed, and the course never loads it:
 * this tool opens /golf/ headless, hands the trail's builders out under another name, paints every model in
 * world-models.js at the game's camera (yaw 45, the same elevation), and writes pictures the game places itself.
 *
 *   node course/tools/bake-world.mjs              every sheet into course/art/world/
 *   node course/tools/bake-world.mjs tree clubhouse    only these sheets (world.json keeps the others)
 *   OUT=/some/dir node course/tools/bake-world.mjs   somewhere else (a look before it is kept)
 *
 * Each model becomes a colour picture and a depth picture, so a person can walk behind a porch post and in
 * front of the wall it stands against. world.json says where each one is on its sheet and where its foot is.
 */
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url)), OUT = process.env.OUT || join(HERE, '../art/world');
const { serve } = await import(join(HERE, '../test/serve.mjs'));
const require = createRequire(join(HERE, 'x.mjs')); let chromium;
for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { ({ chromium } = require(p)); break; } catch (e) {} }
const only = process.argv.slice(2);
const s = await serve(0), host = 'http://localhost:' + s.port;
const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 1280, height: 800 } });
pg.on('console', m => { const t = m.text(); if (/^\[world\]/.test(t)) console.log(t); });
pg.on('pageerror', e => console.log('[pageerror]', e.message));
await pg.route(/supabase|googlesyndication|google-analytics|googletagmanager|doubleclick|jsdelivr/, r => r.abort());
await pg.goto(host + '/golf/', { waitUntil: 'load' });
await pg.waitForFunction(() => window.RTT_PUTT_3D && window.RTT_PUTT && window.PXHD && window.RTT_PUTT_LAND && window.RTT_PUTT_TRAIL, null, { timeout: 90000 });
/* trail.js again, with its builders handed out under another name (the live RTT_PUTT_TRAIL is left alone) */
await pg.evaluate(async () => {
  let src = await (await fetch('/golf/putt/trail.js', { cache: 'no-store' })).text();
  const at = src.lastIndexOf('window.RTT_PUTT_TRAIL = {');
  if (at < 0) throw new Error('trail.js export not found');
  src = src.slice(0, at) + 'window.__CT = { BUILD:BUILD, KIT:KIT, kitOf:kitOf, box:box, gable:gable, hash:hash, vn:vn, fbm:fbm, mats:mats, bushAt:bushAt, rockAt:rockAt, TREEH:TREEH, LMSIZE:LMSIZE };\n'
    + src.slice(at).replace('window.RTT_PUTT_TRAIL = {', 'window.__CT_TRAIL = {');
  (0, eval)(src);
  if (!window.__CT) throw new Error('builders not exported');
});
/* hole3d.js again, under another name, with one change: a voxel is never smaller than __SVMIN (the country club's own rule) */
await pg.evaluate(async () => {
  let src = await (await fetch('/golf/putt/hole3d.js', { cache: 'no-store' })).text();
  const a = 'if (FINE && sv > ART * 0.7) sv = ART * 0.7;', n = src.split(a).length - 1;
  if (n !== 2) throw new Error('hole3d.js voxel cap not found (' + n + ')');
  src = src.split(a).join('if (FINE && sv > Math.max(ART * 0.7, window.__SVMIN || 0)) sv = Math.max(ART * 0.7, window.__SVMIN || 0);');
  if (src.split('window.RTT_PUTT_3D = {').length !== 2) throw new Error('hole3d.js export not found');
  src = src.replace('window.RTT_PUTT_3D = {', 'window.__V3D = {');
  window.__SVMIN = 0.044;
  (0, eval)(src);
});
await pg.addScriptTag({ content: readFileSync(join(HERE, 'world-models.js'), 'utf8') });
const all = await pg.evaluate(() => window.WORLD.sheets()), sheets = all.filter(n => !only.length || only.includes(n));
mkdirSync(OUT, { recursive: true });
/* world.json keeps the sheets this run did not paint as they were */
let index = { art: await pg.evaluate(() => window.WORLD.ART), sheets: {} };
try { const old = JSON.parse(readFileSync(join(OUT, 'world.json'), 'utf8')); for (const k of all) if (old.sheets[k] && !sheets.includes(k)) index.sheets[k] = old.sheets[k]; } catch (e) {}
const t0 = Date.now();
for (const id of sheets) {
  const r = await pg.evaluate(n => window.WORLD.sheet(n), id);
  if (!r) { console.log('EMPTY', id); continue; }
  writeFileSync(join(OUT, id + '.png'), Buffer.from(r.col.split(',')[1], 'base64'));
  writeFileSync(join(OUT, id + '.z.png'), Buffer.from(r.z.split(',')[1], 'base64'));
  index.sheets[id] = { w: r.w, h: r.h, models: r.models }; console.log(id, r.w + 'x' + r.h, Object.keys(r.models).length, 'models');
}
writeFileSync(join(OUT, 'world.json'), JSON.stringify(index) + '\n');
console.log('painted', sheets.length, 'sheets in', ((Date.now() - t0) / 1000).toFixed(1), 's');
await br.close(); process.exit(0);
