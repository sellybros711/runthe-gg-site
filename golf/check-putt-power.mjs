#!/usr/bin/env node
/* THE NEW PULL (?power=b, golf/putt/putt.js POWER): softer short putts, a harder longest one, and easier to hold.
 *
 *   node golf/check-putt-power.mjs            serves the repo itself
 *   node golf/check-putt-power.mjs --trials 60    more pulls by the made up thumb, for a figure worth quoting
 *   node golf/check-putt-power.mjs --thumb        without the holes
 *
 * It is a test behind an address, so half of this holds that nobody without the address has it:
 *  - the curve rises all the way, a tenth of a pull is a tap in, and a full one is a fifth faster than live;
 *  - every recorded route is inside it, so every hole can still be finished and every star still earned;
 *  - at the new top speed no ball goes through a wall on any hole, and none leaves a hole that keeps the live full pull in,
 *    but over a jump the hole itself has;
 *  - with no address the pull is live's to the last digit, and with it a real green and the scored Daily Hole still are;
 *  - a thumb that shakes and rolls as it lifts gets the putt it was holding, and lands nearer a short or middle putt than live.
 */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execSync } from 'node:child_process'; import { createRequire } from 'node:module';
const P = createRequire(import.meta.url)('./putt/putt.js'), W = P.POWER, ROOT = path.resolve(new URL('..', import.meta.url).pathname), ti = process.argv.indexOf('--trials'), TRIALS = ti > 0 ? +process.argv[ti + 1] : 20;
let bad = 0; const claim = (ok, t) => { console.log((ok ? '  ok   ' : '  FAIL ') + t); if (!ok) bad++; };
const top = P.curveFt(1), C1 = P.buildLevel(1, 'main'), speed = (C, ft) => Math.sqrt(2 * P.fricOf(C, P.M.GREEN) * ft);

console.log('\n1. the curve');
{ const f = Array.from({ length:1001 }, (_, i) => P.curveFt(i / 1000)); claim(f.every((v, i) => !i || v > f[i - 1]), 'every bit more pull is a longer putt'); claim(f.every((v, i) => !i || v - f[i - 1] < 0.17), 'and it never jumps');
  claim(f[0] >= 0.5 && f[0] <= 1.5 && f[100] <= 3, `the softest is ${f[0].toFixed(1)} ft and a tenth of a pull ${f[100].toFixed(1)} ft (live ${(P.MAX_FT * 0.1).toFixed(1)})`);
  const up = speed(C1, top) / P.speedFor(C1, P.MAX_FT); claim(up >= 1.19 && up <= 1.31, `a full pull is ${top.toFixed(1)} ft, ${speed(C1, top).toFixed(1)} ft/s, ${Math.round((up - 1) * 100)}% faster than live`); claim(speed(C1, top) / 480 < P.BALL_R / 2, 'and still moves less than half the ball a step');
  claim(W.on === false, 'the switch is off: live players keep the live pull'); }

console.log('\n2. the holes at the new full pull');
if (!process.argv.includes('--thumb')){ const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'golf/putt/routes.json'))), fts = Object.values(R).flatMap(l => (l || []).filter(Array.isArray).map(u => u[1])); claim(fts.length > 1000 && Math.min(...fts) >= P.curveFt(0) && Math.max(...fts) <= top, `all ${fts.length} recorded putts (${Math.min(...fts)} to ${Math.max(...fts)} ft) are inside the curve`);
  const cross = (a, b, w) => { const rx = b[0] - a[0], ry = b[1] - a[1], sx = w[2] - w[0], sy = w[3] - w[1], k = rx * sy - ry * sx; if (Math.abs(k) < 1e-12) return false; const t = ((w[0] - a[0]) * sy - (w[1] - a[1]) * sx) / k, u = ((w[0] - a[0]) * ry - (w[1] - a[1]) * rx) / k; return t > 0 && t < 1 && u > 0.001 && u < 0.999; };
  let holes = 0, putts = 0; const thru = [], lost = [], run = (C, ft, g) => { const v = speed(C, ft); return P.simulate(C, C.tee[0], C.tee[1], Math.cos(g) * v, Math.sin(g) * v, 0); }, fell = r => r.out && !r.ev.some(e => /^(land|hop|cyclone|bolt|fall)$/.test(e[1]));
  for (const t of ['main', 'members']) for (let n = 1; n <= P.TOURS[t].levels.length; n++){ const C = P.buildLevel(n, t); holes++; let plain = 0; for (let i = 0; i < 24; i++){ const r = run(C, top, i * Math.PI / 12 + 0.05), p = r.pts; putts++; if (fell(r)) plain++;
        for (let k = 1; k < p.length; k++){ const a = p[k - 1], b = p[k]; if (a[3] || b[3] || a[4] || b[4] || Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.45) continue; if (C.walls.some(w => cross(a, b, w))){ thru.push(t + ' ' + n); break; } } }
      if (plain && !Array.from({ length:72 }, (_, i) => run(C, P.MAX_FT, i * Math.PI / 36 + 0.05)).some(fell)) lost.push(t + ' ' + n); }
  claim(!thru.length, `${putts} full pulls on all ${holes} holes, none through a wall` + (thru.length ? ': ' + thru.slice(0, 8).join(', ') : '')); claim(!lost.length, 'and none off a hole that keeps the live full pull in' + (lost.length ? ': ' + lost.slice(0, 8).join(', ') : '')); }

console.log('\n3. on the page');
let chromium; try { ({ chromium } = await import('playwright')); } catch (e) { ({ chromium } = await import(execSync('npm root -g').toString().trim() + '/playwright/index.mjs')); }
const T = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.png':'image/png', '.css':'text/css', '.svg':'image/svg+xml', '.webp':'image/webp', '.woff2':'font/woff2' };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT)){ r.writeHead(403); return r.end(); } if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type':T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
await new Promise(r => srv.once('listening', r)); const b = await chromium.launch(), score = {};
for (const q of ['', '?power=b']) for (const [vw, vh, low] of [[390, 844], [390, 844, 1], [844, 390], [1440, 900]]){ const cx = await b.newContext({ viewport:{ width:vw, height:vh } }), pg = await cx.newPage(), errs = [], tag = `${q || 'no address'}, ${vw} x ${vh}${low ? ', from the ball' : ''}: `; pg.on('pageerror', e => errs.push(e.message));
  await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort()); await pg.goto('http://127.0.0.1:' + srv.address().port + '/golf/' + q, { waitUntil:'domcontentloaded' }); await pg.waitForFunction(() => window.RTT_PUTT && window.RTT_PUTT_3D && window.RTT_PUTT_CAM && window.RTT_G3D && document.readyState === 'complete', null, { timeout:60000 }); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { RTT_PUTT._camHold(true); openPutt(); RTT_PUTT._level(1); }); const ready = () => pg.waitForFunction(() => { const S = RTT_PUTT._state(), P = S && S.play; return S && S.screen === 'play' && P && P.v3 && P.camNow; }, null, { timeout:120000 }); await ready(); await pg.waitForTimeout(3500);
  /* A MADE UP THUMB, on a clock of its own: it pulls to about the putt it wants, then every tenth of a second or so it looks at the
     percent on the screen (a fifth of a second late) and moves if that is not the one it wants, never closer than about 2.5 px,
     shaking all the while. After a second and a half it lifts, and rolls about 6 px as it does. Everything it touches is the page's own: the pointer events, the frames, the strike. */
  const r = await pg.evaluate(([trials, seed, low]) => { const K = RTT_PUTT_CAM, S = RTT_PUTT._state(), box = S.cv.getBoundingClientRect(), pn = performance.now.bind(performance), raf = window.requestAnimationFrame, draw = K.draw; let now = pn(), sd = seed, q = []; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280, g = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.28318 * rnd());
    cancelAnimationFrame(S.raf); performance.now = () => now; window.requestAnimationFrame = f => q.push(f); K.draw = () => true; const frame = () => { now += 1000 / 60; const l = q; q = []; l.forEach(f => f(now)); }, pay = () => RTT_PUTT._pull().ft;
    const x = box.x + box.width * 0.55, y = box.y + box.height * (low ? 0.72 : 0.5), out = { on:RTT_PUTT._pull().on, rows:[] };
    q = []; RTT_PUTT._level(1);   // the hole again, its frames on the clock above
    const P2 = () => RTT_PUTT._state().play; for (let i = 0; i < 200 && !(P2().v3 && P2().camNow); i++) frame(); for (let i = 0; i < 150; i++) frame();
    const Q = P2(), b0 = Q.ball.slice(), reset = () => { Q.state = 'aim'; Q.shot = null; Q.ball = b0.slice(); Q.strokes = 0; Q.pow = 0; };
    const cv2 = RTT_PUTT._state().cv, send = (t, dx, dy) => (t === 'pointermove' ? window : cv2).dispatchEvent(new PointerEvent(t, { pointerId:1, pointerType:'touch', isPrimary:true, bubbles:true, clientX:x + dx, clientY:y + dy, buttons:t === 'pointerup' ? 0 : 1 }));
    { send('pointerdown', 0, 0); send('pointermove', 0, 40); frame(); let l = 0; for (let L = 40; L < 500 && Q.pow < 1; L += 1){ send('pointermove', 0, L); l = L; } out.full = l - 18; send('pointermove', 0, 2); frame(); send('pointerup', 0, 2); frame(); reset(); }
    for (const want of [6, 20, 40]){ const err = [], slip = []; for (let k = 0; k < trials; k++){ send('pointerdown', 0, 0); const full = out.full, sh = RTT_PUTT._pull(want).share; let L = 18 + sh * full * (1 + 0.12 * g()), at = 0; const tx = () => 1.2 * g();
          for (let i = 1; i <= 14; i++){ at = L * i / 14; send('pointermove', tx(), at + tx()); frame(); }
          const seen = [], pc = Math.round(sh * 100); for (let i = 0; i < 78; i++){ seen.push(Q.pow); const off = pc - Math.round(seen[Math.max(0, seen.length - 12)] * 100); if (i % 8 === 7 && off) at += Math.max(-12, Math.min(12, off / 100 * full)) + 2.5 * g(); send('pointermove', tx(), at + tx()); frame(); }
          for (let i = 0; i < 12; i++){ send('pointermove', tx(), at + tx()); frame(); } const held = pay(), roll = 6 * g(); for (let i = 1; i <= 3; i++){ send('pointermove', 0, at + roll * i / 3); frame(); } send('pointerup', 0, at + roll); err.push(Q.lastFt - want); slip.push(Q.lastFt - held); if (Q.state !== 'roll') err.push(99); reset(); frame(); }
      const rms = a => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length); out.rows.push({ want, rms:+rms(err).toFixed(2), slip:+rms(slip).toFixed(2), in1:Math.round(100 * err.filter(v => Math.abs(v) <= 1).length / err.length) }); }
    performance.now = pn; window.requestAnimationFrame = raf; K.draw = draw; return out; }, [TRIALS, 4242, !!low]);
  score[(q ? 'new' : 'live') + vw + (low || '')] = r; const say = r.rows.map(o => `${o.want} ft: ${o.in1}% within 1 ft, off by ${o.rms}, the lift moves it ${o.slip}`).join(' | ');
  claim(r.on === !!q && !errs.length, tag + `a full pull is ${r.full} px. ${say}` + (errs.length ? ' ' + errs[0] : ''));
  const f = await pg.evaluate(async () => { const P = RTT_PUTT._state().play, o = []; for (const p of [0.1, 0.5, 1]){ P.pow = p; o.push(RTT_PUTT._pull().ft); } P.pow = 0; return o; }); claim([0.1, 0.5, 1].every((p, i) => Math.abs(f[i] - (q ? P.curveFt(p) : p * P.MAX_FT)) < 1e-9), tag + `10, 50 and 100% are ${f.map(v => v.toFixed(1)).join(', ')} ft`);
  if (q && low){ await pg.evaluate(() => { RTT_PUTT.close(); RTT_PUTT.open(puttHost(), { go:'daily' }); }); await ready(); claim(await pg.evaluate(() => RTT_PUTT._state().round.mode === 'pdaily' && !RTT_PUTT._pull().on), tag + 'the scored Daily Hole keeps the live pull'); }
  await cx.close(); }
{ const n = score.new390.rows, l = score.live390.rows; claim(n[0].rms < l[0].rms * 0.8 && n[1].rms < l[1].rms * 0.95, `on a phone the made up thumb lands nearer on a short putt and a middle one: off by ${[0, 1].map(i => n[i].want + ' ft ' + l[i].rms + ' > ' + n[i].rms).join(', ')}`); claim(n[2].in1 >= l[2].in1 - 12, `and a long one is no harder to land within a foot (${l[2].in1}% > ${n[2].in1}%)`); claim(n.every(o => o.slip < 0.5), 'and the lift hardly moves it'); }
await b.close(); srv.close(); console.log(bad ? `\n${bad} failed` : '\nall passed'); process.exit(bad ? 1 : 0);
