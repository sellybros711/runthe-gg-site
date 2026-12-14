/* BAKE THE PEOPLE (course/art/people/*.png).   node course/tools/bake-people.mjs
 *
 * The people of Run The Course are Run The Tour's golfer (the owner, 2026-12-14: "You can possible use some animations
 * and stuff we've already built in run the tour"). That golfer is a posed 3D model drawn into pixels by golf/golfer3d.js
 * with its own light, outline and contact shading. Run The Course never loads or changes anything in golf/ (course/CLAUDE.md),
 * so the golfer is not shipped: this tool opens Run The Tour in a headless browser on a developer's machine, draws every
 * pose once, and writes PICTURE SHEETS into course/art/people. Only those sheets are served.
 *
 * WHAT IS CHANGED IN THE COPY IT DRAWS FROM (in memory, in that browser, never on disk): seen from 24 degrees, not 42, so
 * a face shows under a brim; the head up when walking; the profile golfer's hair, hairline and caps on the posed golfer;
 * the head a little higher on the shoulders; a cap seated higher. (The owner, 2026-12-14: "Faces look weird and
 * hairline/hair looks off. And some hats are too big and the full shape is cut off".)
 *
 * A SHEET IS COLOURED IN THE GAME, NOT HERE. The renderer picks each pixel's colour as a step (0 to 4) of a five step
 * ramp for its material. So a pixel of skin, hair, shirt, trousers, hat, shoe or beard is written as a CODE: red is the
 * slot (slot * 20 + 10), green is the step (step * 40 + 20), blue is 250. The game reads the code and gives the pixel
 * that person's own colour (render.js, the people). Everything else (eyes, a mouth, a belt, a club) is its real colour.
 * One sheet is one head of hair under one kind of hat: 25 frames across, 8 facings down, each 56 by 72 with the feet at (28, 58).
 *   frames 0 to 7 the walk · 8 standing · 9 to 12 the swing (address, top, impact, finish) · 13 to 15 the putt
 *   frames 16 to 23 the walk with empty hands · 24 standing with empty hands     (staff, and you)
 * A FACE IS PAINTED ON (the owner, 2026-12-14: "Can we paint the faces onto the characters"): eyes with a light in them,
 * brows in the hair's colour, a mouth, and a beard's patch (its own slot: the game gives it the hair's colour, or the
 * skin's for a clean chin). Only where the head is turned to the eye.
 *
 * Re-run it after Run The Tour's golfer changes and you want the change here. It needs Playwright. It writes PNGs and
 * people.json; bump PEOPLE_V in render.js when the sheets change. */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { serve } from '../test/serve.mjs';
const require = createRequire(import.meta.url); let chromium = null;
for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright', '/root/node-tools/node_modules/playwright']) { try { ({ chromium } = require(p)); break; } catch (e) {} }
if (!chromium) { console.error('playwright is not installed'); process.exit(2); }
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../art/people');
const HAIR = ['short', 'long', 'ponytail', 'topknot', 'afro', 'buzz'], HEAD = ['none', 'cap', 'visor'];
const s = await serve(0), br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 390, height: 844 } });
pg.on('pageerror', e => console.log('page error', e.message.slice(0, 200)));
await pg.route(/supabase|googlesyndication|google-analytics|googletagmanager|jsdelivr|fonts\./, r => r.abort());
await pg.goto('http://localhost:' + s.port + '/golf/', { waitUntil: 'domcontentloaded' });
await pg.waitForFunction(() => window.RTT_G3D && typeof DEFLOOK !== 'undefined', null, { timeout: 40000 });
await pg.evaluate(async () => { let src = await (await fetch('/golf/golfer3d.js')).text(); const rep = (a, b) => { if (!src.includes(a)) throw new Error('the golfer changed; this no longer matches: ' + a.slice(0, 50)); src = src.replace(a, b); };
  rep('WALK_N=8, WALK_EL=42', 'WALK_N=8, WALK_EL=24');
  rep("let gaze=walk?norm(add(F,sc(U,-0.14)))", "let gaze=walk?norm(add(F,sc(U,0.06)))");
  rep("const M=MO?profileModel(aim,gear):model(", "const M=(MO&&!MO.pose)?profileModel(aim,gear):model(");
  rep("window.RTT_G3D={API_VERSION:2,", "window.__setMO=v=>{MO=v}; window.__cam=p=>cam(p); window.RTT_G3D={API_VERSION:2,");
  rep("POSES[poseKey],gear);", "POSES[poseKey],gear); window.__M=M;");
  rep("const hc=tp(Pu(kind==='putt'?6.2:5.4,34.2,0));", "const hc=tp(Pu(kind==='putt'?6.2:5.4,walk?37.4:35.6,0));");
  rep("cc=add(hc,sc(hup,hr*0.12))", "cc=add(hc,sc(hup,hr*0.4))");
  delete window.RTT_G3D; const el = document.createElement('script'); el.textContent = src; document.head.append(el); if (!window.RTT_G3D) throw new Error('the copy did not load'); });
fs.mkdirSync(OUT, { recursive: true }); const sheets = [];
for (const hair of HAIR) for (const head of HEAD) {
  const url = await pg.evaluate(({ hair, head }) => {
    const CW = 56, CH = 72, X0 = 4, Y0 = 14, SLOT = { skin: 0, hair: 1, shirt: 2, polo: 2, pants: 3, hat: 4, hatbtn: 4, shoe: 5 }, CLUB = { 'x:#c4ccd4': 1, 'x:#5a636e': 1, 'x:#26262e': 1 };
    const code = (slot, step) => 'rgb(' + (slot * 20 + 10) + ',' + (step * 40 + 20) + ',250)', RAMP = [0, 1, 2, 3, 4, 5, 6].map(sl => [0, 1, 2, 3, 4].map(st => code(sl, st)));
    const P = PXHD.Sprite.prototype; if (!P.__old) P.__old = P.paint; let bare = false;
    const face = (ctx, g) => { const M = window.__M, cam = window.__cam; if (!M || !cam) return; const { hc, look: gz, hup, Lf, hr } = M;
      const at = (f, u, s2) => { const p = [0, 1, 2].map(i => hc[i] + gz[i] * hr * f + hup[i] * hr * u + Lf[i] * hr * s2), q = cam(p); return { x: Math.floor(q[0] + 32), y: Math.floor(q[1] + 72), z: q[2] }; };
      const skin = (x, y, z) => { const c = g[y] && g[y][x]; return !!c && c.m === 'skin' && Math.abs(c.z - z) < 2.6; }, px = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); };
      const front = at(0.9, 0, 0), back = at(-0.9, 0, 0); if ((g[front.y] && g[front.y][front.x] ? Math.abs(g[front.y][front.x].z - front.z) : 99) > Math.abs((g[back.y] && g[back.y][back.x] ? g[back.y][back.x].z : 1e9) - back.z) + 4) return;
      for (let u = -0.34; u > -0.98; u -= 0.1) for (let s2 = -0.72; s2 <= 0.72; s2 += 0.1) { const c = at(Math.sqrt(Math.max(0.05, 1 - s2 * s2 - Math.min(0.9, u * u))) * 0.92, u, s2); if (skin(c.x, c.y, c.z)) px(c.x, c.y, code(6, u < -0.7 ? 1 : 2)); }   // the beard's patch
      for (const sd of [-1, 1]) { const e = at(0.84, -0.02, sd * 0.4); if (!skin(e.x, e.y, e.z)) continue;
        px(e.x, e.y, '#2a1c16'); if (skin(e.x, e.y + 1, e.z)) px(e.x, e.y + 1, '#2a1c16'); if (skin(e.x + 1, e.y, e.z)) px(e.x + 1, e.y, '#2a1c16'); if (skin(e.x + 1, e.y + 1, e.z)) px(e.x + 1, e.y + 1, '#4a342a'); px(e.x, e.y, '#ffffff');
        const b = at(0.8, 0.3, sd * 0.42); for (let k = 0; k < 2; k++) if (skin(b.x + k, b.y, b.z)) px(b.x + k, b.y, code(1, 1)); }
      const m = at(0.86, -0.46, 0); if (skin(m.x, m.y, m.z)) { px(m.x, m.y, '#a8483e'); px(m.x + 1, m.y, '#a8483e'); } };
    P.paint = function (c2, k, fn) { if (bare) for (const row of this.g) for (let x = 0; x < row.length; x++) { const c = row[x]; if (c && CLUB[c.m]) row[x] = null; else if (c && c.m === 'glove') c.m = 'skin'; }
      const r = P.__old.call(this, c2, k, (c, x, y) => (SLOT[c.m] !== undefined ? RAMP[SLOT[c.m]] : fn(c, x, y))); if (k === 1) face(c2, this.g); return r; };
    const look = Object.assign({}, DEFLOOK, { hairStyle: hair, cap: head !== 'none', hatStyle: head === 'visor' ? 'visor' : 'cap', gender: hair === 'long' || hair === 'ponytail' || hair === 'topknot' ? 'female' : 'male' });
    const K = [['walk', ['w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'ws'], 0], ['full', ['A', 'B', 'D', 'C'], 0], ['putt', ['pA', 'pB', 'pC'], 0], ['walk', ['w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'ws'], 1]];
    const cv = document.createElement('canvas'); cv.width = CW * 25; cv.height = CH * 8; const g = cv.getContext('2d');
    try { for (let a = 0; a < 8; a++) { let c = 0; for (const [kind, keys, b] of K) for (const k of keys) { bare = !!b; window.__setMO({ K: 1, EL: kind === 'walk' ? 24 : 26, phase: 0, only: '', part: '', pose: 1 }); let f; try { f = RTT_G3D.draw(look, a * 45, kind, k); } finally { window.__setMO(null); }
          g.drawImage(f.cv, X0, Y0, CW, CH, c * CW, a * CH, CW, CH); c++; } } } finally { P.paint = P.__old; }
    /* the soft ground shadow drawn under each golfer is left out: the game lays its own */
    const im = g.getImageData(0, 0, cv.width, cv.height), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 250) d[i] = d[i + 1] = d[i + 2] = d[i + 3] = 0; g.putImageData(im, 0, 0);
    return cv.toDataURL('image/png'); }, { hair, head });
  const id = hair + '_' + head; fs.writeFileSync(path.join(OUT, id + '.png'), Buffer.from(url.split(',')[1], 'base64')); sheets.push(id); console.log(id, Math.round(fs.statSync(path.join(OUT, id + '.png')).size / 1024) + ' KB');
}
fs.writeFileSync(path.join(OUT, 'people.json'), JSON.stringify({ cell: [56, 72], feet: [28, 58], frames: 25, facings: 8, hair: HAIR, head: HEAD, slots: ['skin', 'hair', 'shirt', 'pants', 'hat', 'shoe', 'beard'], sheets }) + '\n');
await br.close(); process.exit(0);
