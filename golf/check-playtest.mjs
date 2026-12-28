/* THE PLAYABLE ROUND, a private test (golf/play, ?playtest=1).
 *
 *   (nohup python3 -m http.server 8099 &)
 *   node golf/check-playtest.mjs
 *
 *   GATE     without the switch the page asks for none of its files, and no link or button on the site names it
 *   HOLES    each hole: the pin is on the green near nothing steep, no sand or water on the green, the suggested shots reach it
 *   ROUND    three holes played tee to cup by a thumbless player: no error, a card at the end, the same strokes the card shows
 *   SAVES    nothing it does writes to a server or to the wallet, the boards or the saves
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
const HOST = process.env.HOST || 'http://localhost:8099', ROOT = path.resolve(new URL('..', import.meta.url).pathname);
let bad = 0; const ok = (n, p, x) => { if (!p) bad++; console.log((p ? '  ok   ' : ' FAIL  ') + n + (!p && x !== undefined ? '   ' + JSON.stringify(x).slice(0, 500) : '')); };
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const open = async (q) => { const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.addInitScript(() => { localStorage.setItem('bag_tour_done', 'true'); for (let i = 1; i < 6; i++) localStorage.setItem(i === 1 ? 'bag_s1_launch_seen' : 'bag_s' + i + '_launch_seen', '1'); });
  await c.route((u) => u.hostname !== 'localhost' && /^http/.test(u.protocol), (r) => r.abort()); const p = await c.newPage(); p.errs = []; p.reqs = []; p.on('pageerror', (e) => p.errs.push(String(e))); p.on('request', (r) => p.reqs.push([r.method(), r.url()])); await p.goto(HOST + '/golf/' + q, { waitUntil: 'load' }); return p; };

console.log('\nGATE');
{ const p = await open(''); await p.waitForTimeout(2500); ok('the live page asks for none of it', !p.reqs.some((r) => /\/golf\/play\//.test(r[1])), p.reqs.filter((r) => /play\//.test(r[1])));
  ok('and has none of it', await p.evaluate(() => !window.RTT_PLAY && !document.querySelector('.rp') && S.screen !== 'playtest')); await p.context().close();
  const files = []; const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => { if (/^(\.|node_modules|play$)/.test(e.name)) return; const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (/\.(html|js|json|xml|txt|webmanifest)$/.test(e.name)) files.push(f); });
  walk(path.join(ROOT, 'golf')); const link = files.filter((f) => /(href|location|open)[^\n]{0,40}playtest=1/.test(fs.readFileSync(f, 'utf8'))); ok('nothing links to it', !link.length, link); }

console.log('\nHOLES');
const p = await open('?playtest=1'); await p.waitForFunction(() => window.RTT_PLAY && RTT_PLAY.on(), null, { timeout: 60000 });
const H = await p.evaluate(() => [0, 1, 2].map((i) => { const C = RTT_PLAY_COURSE.hole(i), pin = C.pin, G = RTT_SHOT.golfer({ dist: 80, acc: 80, app: 80, sht: 80, scr: 80, bnk: 80, put: 80, clu: 80 }), B = RTT_PLAY.brain(C, G, C.wind); let steep = 0, wet = 0, n = 0;
  for (let x = C.gc[0] - 24; x < C.gc[0] + 24; x++) for (let y = C.gc[1] - 24; y < C.gc[1] + 24; y++) { if (C.sG(x, y) < 0) continue; n++; const k = Math.hypot(...C.grad(x, y)); steep = Math.max(steep, k); if (C.sW(x, y) > -2 || C.sB(x, y) > -.5) wet++; }
  const near = Math.hypot(...C.grad(pin[0], pin[1])), o = B.offer({ x: 0, y: 0, lie: 'tee' }), P = RTT_SHOT.plan(G, { x: 0, y: 0, lie: 'tee' }, o.sel, o.tx, o.ty, C.wind), e = B.look({ x: 0, y: 0, lie: 'tee' }, P);
  return { name: C.name, pin: C.mat(pin[0], pin[1]), in: C.sG(pin[0], pin[1]), steep, near, wet, n, first: e.end.lie, block: e.block, trees: C.trees.length }; }));
for (const h of H) { ok(h.name + ': the pin is on the green, four yards in or more', h.pin === 'green' && h.in >= 4, h); ok('  a green a ball can stop on', h.steep < .13 && h.near < .045, h); ok('  no sand or water on it', !h.wet, h); ok('  the first shot offered finds grass, past every tree', !h.block && ['fw', 'cut', 'green', 'fringe'].includes(h.first), h); }

console.log('\nROUND');
const keys = await p.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => !/resume_view|sess|visit|ts$/.test(k)).map((k) => [k, localStorage[k]])));
await p.evaluate(() => { RTT_PLAY.start({ fast: true }); RTT_PLAY.test.R.pin = 1; RTT_PLAY.test.R.scale = .3; window.dispatchEvent(new Event('resize')); });
const T0 = Date.now(); let last = null; const seen = new Set();
while (Date.now() - T0 < 240000) { const s = await p.evaluate(() => { const T = RTT_PLAY.test, R = T.R; if (!R) return { mode: 'gone' }; if (R.mode === 'intro') T.skip(); const o = { mode: R.mode, hi: R.hi, n: R.strokes, cards: R.cards.map((c) => c && c.n), lie: R.st && R.st.lie };
    if (R.mode === 'ready' && !R.dip.classList.contains('on')) { if (R.P.putt) { const a0 = R.B.toPin(R.st), d = R.B.puttPace(R.st); let best = null; for (let k = -30; k <= 30; k++) { const a = a0 + k * .015, e = RTT_SHOT.run(R.C, R.st.x, R.st.y, a, d, { putt: 1 }), m = e.lie === 'hole' ? 0 : Math.hypot(e.x - R.C.pin[0], e.y - R.C.pin[1]), w = m * 10 + Math.abs(k) * .02; if (!best || w < best.w) best = { w, a }; } R.tx = R.st.x + Math.sin(best.a) * d; R.ty = R.st.y + Math.cos(best.a) * d; T.replan(); } T.swing((Math.random() - .5) * .12); }
    if (R.mode === 'card' && R.hi < 2) { const g = document.querySelector('.rp-dock [data-a=next]'); if (g) g.click(); } return o; }); seen.add(s.mode); last = s; if (s.mode === 'card' && s.hi === 2) break; await p.waitForTimeout(120); }
ok('three holes, tee to cup', last && last.mode === 'card' && last.hi === 2 && last.cards.length === 3 && last.cards.every((n) => n > 0 && n < 12), last);
ok('the card adds up', await p.evaluate(() => { const t = [...document.querySelectorAll('.rp-tb .s td')].map((e) => e.textContent.trim()); return +t[4] === (+t[1]) + (+t[2]) + (+t[3]); }));
ok('no errors', !p.errs.length, p.errs);

console.log('\nSAVES');
const after = await p.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => !/resume_view|sess|visit|ts$/.test(k)).map((k) => [k, localStorage[k]]))); ok('what this browser keeps is untouched', keys === after);
ok('no server was written to', !p.reqs.some((r) => r[0] !== 'GET' && /supabase|\/api\//.test(r[1])), p.reqs.filter((r) => r[0] !== 'GET').slice(0, 5));
await p.evaluate(() => RTT_PLAY.exit()); await p.waitForTimeout(600); ok('leaving goes home, and home is whole', await p.evaluate(() => !document.querySelector('.rp') && S.screen === 'title' && !/playtest/.test(location.search) && !!document.querySelector('#app .screen')));
await b.close(); console.log(bad ? '\n' + bad + ' failed' : '\nplaytest ok'); process.exit(bad ? 1 : 0);
