/* The golf home's pictures (golf/home/tee/): the view from the tee in each season, the player's Putt Putt world as the
 * mini golf corner on the right, that world's turning piece, and the logo dressed for the season.
 *
 *   (nohup python3 -m http.server 8099 &)
 *   node golf/build-home-tee.mjs base xmas d                    one season's base at one size (d desktop, p phone)
 *   node golf/build-home-tee.mjs corner winter p candy,neon     these worlds' corners and turning pieces
 *   node golf/build-home-tee.mjs corner summer d                every world's
 *   node golf/build-home-tee.mjs small                          each desktop base again, smaller, for a phone held sideways
 *   node golf/build-home-tee.mjs logo                           the logos, from golf/lockup-wave.png
 *
 * Bases: xmas (winter in its Christmas dress), winter, summer, harvest. Corners: winter (both winters share them), summer,
 * harvest. golf/build-home-tee-scene.js is the scene, drawn by the game's own renderer; the page lays base, corner and
 * turning piece on each other (fthPlace in golf/index.html, whose FTH_AT holds the places this prints).
 *
 * A NEW WORLD: give it a row in SPINS and SLOTS there, run its corners (both sizes, every season), add its theme and
 * colour to FTH_WORLD in golf/index.html. A NEW SEASON: a look in the scene (SXS, NG, NS and the build functions), its
 * base, its corners and its logo, and a row in FTH_VIEW. Then bump FTH_V, so a returning player is not shown the old one.
 */
import { execSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url)), OUT = join(HERE, 'home/tee');
const HOST = process.env.HOST || 'http://localhost:8099';
const { chromium } = await import('playwright').catch(() => import(pathToFileURL(join(execSync('npm root -g').toString().trim(), 'playwright/index.mjs')).href));
const [what, season, size, only] = process.argv.slice(2);
const save = (files) => { mkdirSync(OUT, { recursive: true });
  for (const [n, url] of Object.entries(files)) { const b = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(join(OUT, n), b); console.log(n, (b.length / 1024).toFixed(1) + ' KB'); } };

// the game's own wordmark (four frames of its waving flag), with snow on it in winter, leaves and a pumpkin at harvest
const LOGOS = async () => {
  const im = new Image(); im.src = 'lockup-wave.png'; await im.decode();
  const W = 104, H = 52, TOP = 4, out = {}, mk = () => { const c = document.createElement('canvas'); c.width = W * 4; c.height = H; return c; };
  const base = mk(); base.getContext('2d').drawImage(im, 0, 0, W * 4, H - TOP, 0, TOP, W * 4, H - TOP);
  const D = base.getContext('2d').getImageData(0, 0, W * 4, H).data;
  const dress = (name, f) => { const c = mk(), x = c.getContext('2d'); x.drawImage(base, 0, 0);
    if (f) for (let i = 0; i < 4; i++) f((px, py, col) => { x.fillStyle = col; x.fillRect(i * W + px, py, 1, 1); }, (px, py) => D[(py * W * 4 + i * W + px) * 4 + 3] > 128);
    out['logo-' + name + '.png'] = c.toDataURL('image/png'); };
  dress('summer');
  dress('winter', (put, on) => { const drift = [0, 1, 1, 0, 0, 1, 1, 1, 0, 0, 1, 0], first = (x, y) => { while (y < H - 1 && !on(x, y)) y++; return y; };
    for (let x = 1; x < 88; x++) { const y = first(x, 0);   // on RUN THE, and on TOUR where nothing stands over it
      if (y < 34 && y > 1 && [0, 1, 2, 3, 4].every((m) => on(x, y + m))) { for (let k = -1 - (y > 14 ? drift[Math.floor(x / 3) % 12] : 0); k <= 0; k++) put(x, Math.max(0, y + k), '#f6faff'); if ((x * 7 + Math.floor(x / 4)) % 5 === 0) put(x, y + 1, '#c4d8f4'); } }
    for (let x = 1; x < 103; x++) { if ((x > 8 && x < 80) || (x > 89 && x < 94)) continue; const y = first(x, 30); if (y > 33 && y < 48) { put(x, y, '#f6faff'); put(x, Math.min(y + 1, 49), '#d6e4f8'); } } });
  dress('harvest', (put) => { const P = ['....g....', '...kgk...', '.kkoOokk.', 'koOooOook', 'koOooOook', 'koOooOook', '.kkkkkkk.'], C = { g: '#5a702a', o: '#f08a24', O: '#c86214', k: '#281006' };
    P.forEach((r, j) => [...r].forEach((c, k) => { if (C[c]) put(82 + k, 38 + j, C[c]); }));
    [[6, 43, '#e0483e'], [7, 43, '#e0483e'], [12, 45, '#ffbe3c'], [24, 46, '#f08a24'], [25, 46, '#f08a24'], [52, 45, '#ffbe3c'], [60, 46, '#e0483e'], [97, 42, '#ffbe3c'], [98, 42, '#ffbe3c']].forEach((q) => put(...q)); });
  return out;
};

// the wide bases at 1500 x 625, for a phone held sideways
const SMALL = async (names) => { const out = {}; for (const n of names) { const im = new Image(); im.src = `home/tee/base-${n}-d.webp?${Date.now()}`; await im.decode();
  const c = document.createElement('canvas'); c.width = 1500; c.height = 625; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, 1500, 625); out[`base-${n}-l.webp`] = c.toDataURL('image/webp', 0.8); } return out; };

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 1280, height: 800 } });
pg.setDefaultTimeout(0);
await pg.route(/supabase|googlesyndication|google-analytics|googletagmanager|doubleclick/, (r) => r.abort());
await pg.goto(HOST + '/golf/', { waitUntil: 'domcontentloaded', timeout: 600000 });
try {
  if (what === 'logo') save(await pg.evaluate(LOGOS));
  else if (what === 'small') save(await pg.evaluate(SMALL, ['xmas', 'winter', 'summer', 'harvest']));
  else {
    await pg.waitForFunction(() => window.RTT_PUTT_3D && window.RTT_PUTT && window.PXHD && window.RTT_PUTT_LAND && window.RTT_PUTT_TRAIL, null, { timeout: 600000 });
    // trail.js again, with its builders handed out under another name (the live RTT_PUTT_TRAIL is left alone), and hole3d.js
    // again with a floor under its voxel size (without one a close-up's voxels grow with the cube of the zoom) and a finer shadow map
    await pg.evaluate(async () => {
      const get = async (u) => (await fetch(u, { cache: 'no-store' })).text(), has = (s, a, n) => { if (s.split(a).length - 1 !== n) throw new Error('not found: ' + a); };
      const t = await get('/golf/putt/trail.js'), at = t.lastIndexOf('window.RTT_PUTT_TRAIL = {'); if (at < 0) throw new Error('trail.js export not found');
      (0, eval)(t.slice(0, at) + 'window.__CT = { BUILD:BUILD, KIT:KIT, box:box, gable:gable, hash:hash, vn:vn, fbm:fbm, mats:mats, bushAt:bushAt, LMSIZE:LMSIZE };\n' + t.slice(at).replace('window.RTT_PUTT_TRAIL = {', 'window.__CT_TRAIL = {'));
      const h = await get('/golf/putt/hole3d.js'), cap = 'if (FINE && sv > ART * 0.7) sv = ART * 0.7;'; has(h, cap, 2); has(h, 'HMS = 0.25,', 1);
      (0, eval)(h.split(cap).join('if (FINE && sv > Math.max(ART * 0.7, window.__SVMIN || 0)) sv = Math.max(ART * 0.7, window.__SVMIN || 0);').replace('HMS = 0.25,', 'HMS = (window.__HMS || 0.25),'));
    });
    await pg.addScriptTag({ path: join(HERE, 'build-home-tee-scene.js') });
    const themes = what !== 'corner' ? [] : only ? only.split(',') : await pg.evaluate(() => RTT_PUTT.TOURS.main.worlds.map((w) => w.theme));
    // a few worlds at a time, saved as they come
    for (let i = 0; i < Math.max(1, themes.length); i += 4) {
      const t0 = Date.now(), r = await pg.evaluate((a) => window.RTT_HOME_SCENE.set(...a), [size, season, themes.slice(i, i + 4)]);
      save(r.files); console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', JSON.stringify(r.layers));
    }
  }
} finally { await b.close(); }
