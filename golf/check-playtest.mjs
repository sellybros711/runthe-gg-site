/* THE PLAYABLE ROUND, a private test (golf/play, ?playtest=1).
 *
 *   (nohup python3 -m http.server 8099 &)
 *   node golf/check-playtest.mjs
 *
 *   GATE     without the switch the page asks for none of its files, and no link or button on the site names it
 *   HOLES    each hole: the pin is on the green near nothing steep, no sand or water on the green, the suggested shots reach it
 *   ROUND    three holes played tee to cup by a thumbless player: no error, a card at the end, the same strokes the card shows
 *   SWING    the three taps: dead on is pure, early is early and late is late, a short top is a short shot, no second tap costs nothing
 *   SETUP    a drag on the zone moves it, on the flight bends it, on the ground only looks round; a locked club keeps its range
 *   SOUND    every sound has its file and its line in CREDITS.md, all CC0, and none plays before a touch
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
const keys = await p.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => !/resume_view|sess|visit|ts$|^rtt_play_/.test(k)).map((k) => [k, localStorage[k]])));
await p.evaluate(() => { RTT_PLAY.start({ fast: true }); RTT_PLAY.test.R.pin = 1; RTT_PLAY.test.R.scale = .2; RTT_PLAY.test.R.V.detail(.12); window.dispatchEvent(new Event('resize')); });
const T0 = Date.now(); let last = null; const seen = new Set();
while (Date.now() - T0 < 240000) { const s = await p.evaluate(() => { const T = RTT_PLAY.test, R = T.R; if (!R) return { mode: 'gone' }; if (R.mode === 'intro') T.skip(); const o = { mode: R.mode, hi: R.hi, n: R.strokes, cards: R.cards.map((c) => c && c.n), lie: R.st && R.st.lie };
    if (R.mode === 'ready' && !R.dip.classList.contains('on')) { if (R.P.putt) { const a0 = R.B.toPin(R.st), d = R.B.puttPace(R.st); let best = null; for (let k = -30; k <= 30; k++) { const a = a0 + k * .015, e = RTT_SHOT.run(R.C, R.st.x, R.st.y, a, d, { putt: 1 }), m = e.lie === 'hole' ? 0 : Math.hypot(e.x - R.C.pin[0], e.y - R.C.pin[1]), w = m * 10 + Math.abs(k) * .02; if (!best || w < best.w) best = { w, a }; } R.tx = R.st.x + Math.sin(best.a) * d; R.ty = R.st.y + Math.cos(best.a) * d; T.replan(); } T.swing((Math.random() - .5) * .12); }
    if (R.mode === 'card' && R.hi < 2) { const g = document.querySelector('.rp-dock [data-a=next]'); if (g) g.click(); } return o; }); seen.add(s.mode); last = s; if (s.mode === 'card' && s.hi === 2) break; await p.waitForTimeout(120); }
ok('three holes, tee to cup', last && last.mode === 'card' && last.hi === 2 && last.cards.length === 3 && last.cards.every((n) => n > 0 && n < 12), last);
ok('the card adds up', await p.evaluate(() => { const t = [...document.querySelectorAll('.rp-tb .s td')].map((e) => e.textContent.trim()); return +t[4] === (+t[1]) + (+t[2]) + (+t[3]); }));
ok('no errors', !p.errs.length, p.errs);

console.log('\nSWING');
{ await p.evaluate(() => { RTT_PLAY.start({}); RTT_PLAY.test.R.pin = 1; RTT_PLAY.test.R.scale = .2; RTT_PLAY.test.R.V.detail(.12); window.dispatchEvent(new Event('resize')); }); await p.waitForFunction(() => RTT_PLAY.test.R.mode === 'intro', null, { timeout: 60000 }); await p.evaluate(() => RTT_PLAY.test.skip()); await p.waitForFunction(() => RTT_PLAY.test.R.mode === 'ready', null, { timeout: 30000 });
  // the clock is held still, so a slow machine cannot move a tap
  const sw = (r, g) => p.evaluate(([r, g]) => { const T = RTT_PLAY.test, R = T.R, real = performance.now; T.place(0, 235, 'fw', 1); R.rng = () => .5; let t = real.call(performance); performance.now = () => t; try { T.tap(t / 1000); const s = R.sw, full = R.P.d; t = (s.t1 + s.up * g) * 1000; T.tap(t / 1000); const at = s.imp; t = at * 1000 + r * s.gold; T.tap(t / 1000); return { how: R.shot.how, d: Math.hypot(R.shot.lx, R.shot.ly - 235), side: R.shot.lx, full, gold: s.gold, late: R.impactAt - at }; } finally { performance.now = real; } }, [r, g]);
  const a = await sw(0, 1), e = await sw(-.8, 1), l = await sw(.8, 1), f = await sw(-2, 1), th = await sw(2, 1), q = await sw(0, .75), o = await sw(0, 1.1);
  ok('dead on is pure, and struck on the light', a.how === 'pure' && Math.abs(a.late) < .001, a); ok('inside the gold is good either side', e.how === 'good' && l.how === 'good', [e, l]); ok('early goes left, late goes right', e.side < a.side && l.side > a.side, [e.side, a.side, l.side]); ok('very early is fat and short, very late is thin', f.how === 'fat' && th.how === 'thin' && f.d < a.d * .9, [f, th]);
  ok('three quarters up is three quarters of the carry', Math.abs(q.d / a.d - .75) < .05, [q.d, a.d]); ok('past the top is a narrower gold', o.gold < a.gold * .95, [o.gold, a.gold]); ok('the gold is a human one', a.gold > 34 && a.gold < 90, a.gold); const nr = await sw(.45, 1); ok('near is good, and only the middle of it is pure', nr.how === 'good', nr); ok('swinging past the top without catching it loses yards', (await sw(.8, 1.1)).d < l.d + 1, l);
  const W = await p.evaluate(() => { const Z = RTT_SHOT, w = (lv, v) => { Z.timing(lv); const G = Z.golfer({ dist: v, acc: v, app: v, sht: v, scr: v, bnk: v, put: v, clu: v }), st = { x: 0, y: 0, lie: 'fw' }, P = Z.plan(G, st, { club: 6, shape: 0, hgt: 0, spin: 0 }, 0, 150, null), q = Z.windows(P, st, 6, 0); return [q.gold, q.pure]; }; const o = { easy: w('easy', 80), low: w('middle', 65), mid: w('middle', 80), top: w('middle', 95), hard: w('hard', 80), slow: Z.pace(12, 'fw').down, fast: Z.pace(0, 'fw').down, rough: Z.pace(6, 'rough').down, fw: Z.pace(6, 'fw').down }; Z.timing('middle'); return o; });
  ok('three levels, each tighter than the last', W.easy[0] > W.mid[0] && W.mid[0] > W.hard[0] && W.easy[1] > W.mid[1] && W.mid[1] > W.hard[1], W); ok('ratings widen both windows', W.top[0] > W.low[0] * 1.6 && W.top[1] > W.low[1] * 1.6, W); ok('a driver comes down quicker than a wedge, and rough quicker than fairway', W.fast < W.slow && W.rough < W.fw, W);
  const c = await p.evaluate(async () => { const T = RTT_PLAY.test, R = T.R; T.place(0, 235, 'fw', 1); const n = R.strokes; T.tap(performance.now() / 1000 - 9); await new Promise((r) => { const i = setInterval(() => { if (!R.sw) { clearInterval(i); r(); } }, 40); setTimeout(r, 6000); }); return [n, R.strokes, R.mode, !!R.sw]; }); ok('no second tap: he stands off, and it costs nothing', c[0] === c[1] && c[2] === 'ready' && !c[3], c); }

console.log('\nSETUP');
{ const at = (w) => p.evaluate((w) => { const R = RTT_PLAY.test.R; if (w === 'arc') return R.grip.slice(0, 2); if (w === 'ground') return [70, 640]; const q = R.V.at(R.tx, R.ty, R.C.h(R.tx, R.ty) + .05); return [q[0], q[1]]; }, w), st = () => p.evaluate(() => { const R = RTT_PLAY.test.R; return { x: R.tx, y: R.ty, s: R.sel.shape, h: R.sel.hgt, yaw: R.look.yaw, club: R.sel.club, w: R.P.aL + R.P.aR, n: R.strokes, sw: !!R.sw }; });
  const drag = async (w, dx, dy) => { const [x, y] = await at(w); await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 8; i++) { await p.mouse.move(x + dx * i / 8, y + dy * i / 8); await p.waitForTimeout(40); } await p.mouse.up(); await p.waitForTimeout(300); };
  await p.evaluate(() => RTT_PLAY.test.place(0, 235, 'fw', 1)); await p.waitForTimeout(900); const s0 = await st(); await drag('zone', 40, 18); const s1 = await st(); ok('the zone goes where it is dragged', s1.x > s0.x + 2 && Math.hypot(s1.x, s1.y - 235) < Math.hypot(s0.x, s0.y - 235) - 2, [s0, s1]); await p.waitForTimeout(1500);
  await drag('arc', 60, -30); const s2 = await st(); ok('the flight bends and rises', s2.s < -.3 && s2.h > .1, s2); ok('and the zone says what it costs', s2.w > s1.w * 1.02, [s1.w, s2.w]); await drag('ground', 90, 0); const s3 = await st(); ok('the ground only turns the camera', Math.abs(s3.x - s2.x) < .01 && s3.yaw !== s2.yaw && !s3.sw, [s2, s3]);
  const k = await p.evaluate(() => { const T = RTT_PLAY.test, R = T.R; document.querySelector('.rp-strip [data-c="9"]').click(); const a = Math.hypot(R.tx - R.st.x, R.ty - R.st.y), m = R.B.rc(R.st, R.sel, 9, R.P.dir).max; R.ty += 200; T.replan(); return [a, m, Math.hypot(R.tx - R.st.x, R.ty - R.st.y), R.sel.club]; }); ok('a club he picks keeps the zone in its range', k[3] === 9 && k[2] <= k[1] + 2, k); }

console.log('\nSOUND');
{ const dir = path.join(ROOT, 'golf/play/sounds'), have = fs.readdirSync(dir).filter((f) => /mp3$/.test(f)).map((f) => f.slice(0, -4)).sort(), names = await p.evaluate(() => RTT_PLAY_SOUND.NAMES.slice().sort()), cr = fs.readFileSync(path.join(dir, 'CREDITS.md'), 'utf8').split('\n'); ok('every sound has its file', JSON.stringify(have) === JSON.stringify(names), [have, names]);
  ok('and its line, public domain', names.every((n) => cr.some((l) => l.includes('`' + n + '.mp3`') && /freesound\.org\/people/.test(l) && /CC0 1\.0/.test(l)))); const q = await open('?playtest=1'); await q.waitForFunction(() => window.RTT_PLAY && RTT_PLAY.on(), null, { timeout: 60000 }); await q.waitForTimeout(1500); ok('nothing is decoded before a touch', await q.evaluate(() => RTT_PLAY_SOUND.ready() === 0)); await q.context().close(); }

console.log('\nSAVES');
const after = await p.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => !/resume_view|sess|visit|ts$|^rtt_play_/.test(k)).map((k) => [k, localStorage[k]]))); ok('what this browser keeps is untouched', keys === after);
ok('no server was written to', !p.reqs.some((r) => r[0] !== 'GET' && /supabase|\/api\//.test(r[1])), p.reqs.filter((r) => r[0] !== 'GET').slice(0, 5));
await p.evaluate(() => RTT_PLAY.exit()); await p.waitForTimeout(600); ok('leaving goes home, and home is whole', await p.evaluate(() => !document.querySelector('.rp') && S.screen === 'title' && !/playtest/.test(location.search) && !!document.querySelector('#app .screen')));
await b.close(); console.log(bad ? '\n' + bad + ' failed' : '\nplaytest ok'); process.exit(bad ? 1 : 0);
