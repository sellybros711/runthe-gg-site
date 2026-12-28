/* The playable round's scenery (golf/play/props-<season>.webp, its places written into view.js): trees from the side and from
 * above, the clubhouse, a grandstand, a cart, a snowman, a lamp. Drawn by the same scene and renderer as the golf home's
 * picture (golf/build-home-tee-scene.js), so the course the player walks onto is the one on the home.
 *
 *   (nohup python3 -m http.server 8099 &)
 *   node golf/play/build-props.mjs            both seasons
 *
 * Then bump PROPS_V in golf/play/view.js. */
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = fileURLToPath(new URL('.', import.meta.url)), HOST = process.env.HOST || 'http://localhost:8099';
const { chromium } = await import('playwright').catch(() => import(pathToFileURL(join(execSync('npm root -g').toString().trim(), 'playwright/index.mjs')).href));
const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1280, height: 800 } });
pg.setDefaultTimeout(0); pg.on('pageerror', (e) => console.log('ERR', e.message));
await pg.route(/supabase|googlesyndication|google-analytics|googletagmanager|doubleclick/, (r) => r.abort());
await pg.goto(HOST + '/golf/', { waitUntil: 'domcontentloaded', timeout: 600000 });
await pg.waitForFunction(() => window.RTT_PUTT_3D && window.RTT_PUTT && window.PXHD && window.RTT_PUTT_LAND && window.RTT_PUTT_TRAIL, null, { timeout: 600000 });
await pg.evaluate(async () => {   // the same two patches as build-home-tee.mjs
  const get = async (u) => (await fetch(u, { cache: 'no-store' })).text();
  const t = await get('/golf/putt/trail.js'), at = t.lastIndexOf('window.RTT_PUTT_TRAIL = {');
  (0, eval)(t.slice(0, at) + 'window.__CT = { BUILD:BUILD, KIT:KIT, box:box, gable:gable, hash:hash, vn:vn, fbm:fbm, mats:mats, bushAt:bushAt, LMSIZE:LMSIZE };\n' + t.slice(at).replace('window.RTT_PUTT_TRAIL = {', 'window.__CT_TRAIL = {'));
  const h = await get('/golf/putt/hole3d.js'), cap = 'if (FINE && sv > ART * 0.7) sv = ART * 0.7;';
  (0, eval)(h.split(cap).join('if (FINE && sv > Math.max(ART * 0.7, window.__SVMIN || 0)) sv = Math.max(ART * 0.7, window.__SVMIN || 0);').replace('HMS = 0.25,', 'HMS = (window.__HMS || 0.25),'));
});
// the scene, with one more door: prop() draws one thing alone on nothing
const PROP = `function prop(season, elev, art, bx, build, o){ o = o || {}; XMAS = !!o.xmas; SEA = season; FMTO = TFMT.d; THEME = null; STY = null; GLOWS = []; BULBS = []; POSTS = []; MARKS = {}; TEE_ELEV = ELEV = elev; window.__SVMIN = o.sv || 0.044; SVC = o.sv || 0.044; window.__HMS = 0.25;
  var r = renderLand({ gain:1.4, bg:'#dce6f4', h:function(){ return 0; }, mat:function(){ return ['g']; }, build:function(B){ build(B, { BUILD:CT.BUILD, xmasTree:xmasTree, seasonTree:seasonTree, clubhouse:clubhouse, stand:stand, snowGolfer:snowGolfer, teeCart:teeCart, lamp:lamp, leaderboard:leaderboard, hash:hash }); }, mats:{ g:['#dce6f4', '#dce6f4', '#dce6f4', 0] } }, bx, art, 0.125, o.z || 14, true);
  var c = cutout(r); if (season === 'winter' && !o.dry) snowPass(c, r, 0.35); grade(c, -1e6, -1e6 + 1);
  lights(c.getContext('2d'), r, 0, 0, [], o.glow || 1);
  var a = r.pr(0, 0, 0), t = trimBox(c); if (Array.isArray(t)) t = { x0:t[0], y0:t[1], x1:t[2], y1:t[3] };
  var x0 = Math.max(0, Math.floor(t.x0)), y0 = Math.max(0, Math.floor(t.y0)), x1 = Math.ceil(t.x1) + 1, y1 = Math.ceil(t.y1) + 1;
  return { cv:crop(c, x0, y0, x1 - x0, y1 - y0), ax:a[0] - x0, ay:a[1] - y0, art:art }; }
return { set:set, prop:prop };`;
let src = readFileSync(join(HERE, '../build-home-tee-scene.js'), 'utf8');
src = src.replace('return { set:set };', PROP); await pg.addScriptTag({ content: src });
const meta = {};
for (const season of ['winter', 'summer']) {
  const out = await pg.evaluate((season) => { const P = RTT_HOME_SCENE.prop, W = season === 'winter', L = [], A = 0.036;   // fine enough that a pine still has boughs on it when you stand beside it
    const add = (id, r) => L.push(Object.assign({ id }, r));
    const tree = (id, el, k, i, h, cr, x) => add(id, P(season, el, A, [-6.5, -7, 6.5, 7], (B, T) => { if (x) T.xmasTree(B, 0, 0, h, cr, { near: 1 }); else T.BUILD[k](B, { x: 0, y: 0, h, cr, th: W ? (k === 'dead' ? 's-dead' : 's-winter') : 'clubhouse' }, i); }, { xmas: !!x, z: 13, glow: 1.4, sv: 0.03 }));
    const set = W ? [['pine', 1, 9.4, 3.1], ['pine', 2, 8.2, 3.0], ['pine', 5, 10.2, 3.0], ['dead', 3, 8.2, 3.2]] : [['pine', 1, 9.4, 3.1], ['broad', 2, 8.0, 3.4], ['broad', 5, 8.8, 3.6], ['broad', 7, 7.2, 3.2]];
    set.forEach((q, j) => { tree('t' + j, 14, q[0], q[1], q[2], q[3]); tree('o' + j, 78, q[0], q[1], q[2], q[3]); });
    if (W) { tree('t4', 14, 'pine', 1, 9.2, 3.3, 1); tree('o4', 78, 'pine', 1, 9.2, 3.3, 1); }
    add('club', P(season, 13, 0.062, [-19, -26, 19, 6], (B, T) => T.clubhouse(B), { z: 20, xmas: W, glow: 0.45, sv: 0.05 }));
    add('stand', P(season, 13, 0.05, [-7, -5, 7, 5], (B, T) => T.stand(B, 0, 0, 12, 5, 1), { z: 9 }));
    add('cart', P(season, 14, 0.026, [-1.6, -1, 1.6, 1], (B, T) => T.teeCart(B, 0, 0), { z: 3, sv: 0.018 }));
    add('lamp', P(season, 14, 0.06, [-2, -2, 2, 2], (B, T) => T.lamp(B, 0, 0), { z: 9, glow: 1.3 }));
    if (W) add('snowman', P(season, 14, 0.03, [-1.6, -1.6, 2, 1.6], (B, T) => T.snowGolfer(B, 0, 0, 3.2), { z: 4, dry: 1, sv: 0.02 }));
    // packed in shelves, a clear pixel between
    const big = 2048; let x = 1, y = 1, row = 0; const at = {}; L.sort((a, b) => b.cv.height - a.cv.height);
    for (const p of L) { if (x + p.cv.width + 1 > big) { x = 1; y += row + 2; row = 0; } at[p.id] = [x, y, p.cv.width, p.cv.height, +p.ax.toFixed(1), +p.ay.toFixed(1), p.art]; p.x = x; p.y = y; x += p.cv.width + 2; row = Math.max(row, p.cv.height); }
    const H = 2 ** Math.ceil(Math.log2(y + row + 1)), c = document.createElement('canvas'); c.width = big; c.height = H; const g = c.getContext('2d'); for (const p of L) g.drawImage(p.cv, p.x, p.y);
    return { url: c.toDataURL('image/webp', 0.9), at, W: big, H }; }, season);
  const buf = Buffer.from(out.url.split(',')[1], 'base64'); writeFileSync(join(HERE, 'props-' + season + '.webp'), buf);
  meta[season] = { W: out.W, H: out.H, at: out.at }; console.log(season, out.W, out.H, (buf.length / 1024).toFixed(0) + ' KB', Object.keys(out.at).join(' '));
}
// the places go into view.js itself, so a picture and its places can never be two different builds
const vf = join(HERE, 'view.js'); writeFileSync(vf, readFileSync(vf, 'utf8').replace(/PROPS=\/\*PROPS\*\/.*;\n/, 'PROPS=/*PROPS*/' + JSON.stringify(meta) + ';\n')); await b.close();
