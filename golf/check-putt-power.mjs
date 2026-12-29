#!/usr/bin/env node
/* HOW FAR A PULL SENDS THE BALL (golf/putt/putt.js POWER): a real tap at the bottom, the same full pull, and steady to hold.
 *
 *   node golf/check-putt-power.mjs            serves the repo itself
 *   node golf/check-putt-power.mjs --trials 60    more pulls by the made up thumb, for a figure worth quoting
 *   node golf/check-putt-power.mjs --thumb        without the holes
 *
 * WHICH CURVE IS LIVE IS PINNED HERE (and in check-putt-camera): with nothing in the address a pull is the soft curve. Change it on
 * purpose or not at all. The live set is c (POWER.sets): the travel players knew, a gentle curve, a line in step with it. Also held:
 *  - the curve rises all the way, its softest is a tap of under half a foot, and a full pull is MAX_FT to the last digit, so nothing a
 *    player could reach or not reach has changed at the top;
 *  - every recorded route is inside it, so every hole can still be finished and every star still earned;
 *  - the softest tap beside a cup drops, and on every hole a tap comes to rest: none creeps on to the time limit;
 *  - ?power=a is the old pull to the last digit, with the old travel, release and fine aim, and ?power=b, ?rel= and ?fine= do what they say;
 *  - a pull is worth the same wherever the thumb lands, as far as a phone has room under it;
 *  - the Daily Hole goes by its own date: the old pull up to the day before POWER.day and the new one from it, whatever the address;
 *  - a thumb that shakes and rolls as it lifts gets the putt it was holding, and is as good with this pull as with the old one.
 */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execSync } from 'node:child_process'; import { createRequire } from 'node:module';
const P = createRequire(import.meta.url)('./putt/putt.js'), W = P.POWER, ROOT = path.resolve(new URL('..', import.meta.url).pathname), ti = process.argv.indexOf('--trials'), TRIALS = ti > 0 ? +process.argv[ti + 1] : 60;
let bad = 0; const claim = (ok, t) => { console.log((ok ? '  ok   ' : '  FAIL ') + t); if (!ok) bad++; };
const top = P.curveFt(1), C1 = P.buildLevel(1, 'main');

console.log('\n1. the curve');
{ const f = Array.from({ length:1001 }, (_, i) => P.curveFt(i / 1000)); claim(f.every((v, i) => !i || v > f[i - 1]), 'every bit more pull is a longer putt'); claim(f.every((v, i) => !i || v - f[i - 1] < 0.17), 'and it never jumps');
  claim(f[0] >= 0.3 && f[0] <= 0.5 && f[100] >= 2 && f[100] <= 2.6 && f[500] >= 17 && f[500] <= 18, `the softest is ${f[0].toFixed(1)} ft and a tenth of a pull ${f[100].toFixed(1)} ft (it was ${(P.MAX_FT * 0.1).toFixed(1)}), and half is ${f[500].toFixed(1)}`); claim(top === P.MAX_FT && P.MAX_FT === 42, `a full pull is ${top} ft, ${P.speedFor(C1, top).toFixed(1)} ft/s, exactly what it was`);
  claim(W.live === 'c' && Object.values(W.sets).every(s => P.curveFt(1, s) === P.MAX_FT), 'set c is the pull players have, and every set has the same full pull'); claim(/^20\d\d-\d\d-\d\d$/.test(W.day), `the Daily Hole takes it from ${W.day}`);
  if (new Date().toISOString().slice(0, 10) >= W.day) console.log('  note the Daily Hole is on this curve. If that is not live yet, move POWER.day past the day it will be'); }

console.log('\n2. the holes, and the softest taps');
if (!process.argv.includes('--thumb')){ const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'golf/putt/routes.json'))), fts = Object.values(R).flatMap(l => (l || []).filter(Array.isArray).map(u => u[1])); claim(fts.length > 1000 && Math.min(...fts) >= P.curveFt(0) && Math.max(...fts) <= top, `all ${fts.length} recorded putts (${Math.min(...fts)} to ${Math.max(...fts)} ft) are inside the curve`);
  // a tap from just outside the cup, from all round it, straight at it, with half its own width of lip to cross
  let taps = 0, far = 0; const miss = [], creep = [], go = (C, x, y, g, ft) => { const v = P.speedFor(C, ft); return P.simulate(C, x, y, Math.cos(g) * v, Math.sin(g) * v, 0); }, soft = P.curveFt(0), flat = P.finishCourse({ bounds:[-20, -20, 20, 20], comps:[], stimp:9, cup:[0, 0], cupR:P.CUP_R_MINI, matFn:() => P.M.GREEN });
  for (let i = 0; i < 24; i++) for (const d of [0.26, 0.3, 0.4, 0.5]){ const g = i * Math.PI / 12; taps++; if (!go(flat, -Math.cos(g) * d, -Math.sin(g) * d, g, soft).holed) miss.push(d); } claim(!miss.length, `the softest tap, ${soft.toFixed(1)} ft, drops from up to half a foot out, all ${taps} ways` + (miss.length ? ': missed from ' + [...new Set(miss)].join(', ') : ''));
  let was = 0, now = 0; for (const t of ['main', 'members']) for (let n = 1; n <= P.TOURS[t].levels.length; n++){ const C = P.buildLevel(n, t), run = ft => { let k = 0; for (let i = 0; i < 6; i++) for (const [x, y] of [C.tee, [C.cup[0] + Math.cos(i) * 1.2, C.cup[1] + Math.sin(i) * 1.2]]){ if (C.mats.at(x, y) !== P.M.GREEN) continue; const r = go(C, x, y, i * Math.PI / 3 + 0.2, ft); if (r.t > 23.9) k++; far++; } return k; }; const a = run(P.MAX_FT * 0.021), b = run(soft); was += a; now += b; if (b > a) creep.push(t + ' ' + n); }
  claim(now <= was, `${far} taps by the tee and the cup of every hole: ${now} still rolling at the time limit at the new softest, ${was} at the old` + (creep.length ? ' (' + creep.slice(0, 8).join(', ') + ')' : '')); }

console.log('\n3. on the page');
let chromium; try { ({ chromium } = await import('playwright')); } catch (e) { ({ chromium } = await import(execSync('npm root -g').toString().trim() + '/playwright/index.mjs')); }
const T = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.png':'image/png', '.css':'text/css', '.svg':'image/svg+xml', '.webp':'image/webp', '.woff2':'font/woff2' };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT)){ r.writeHead(403); return r.end(); } if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type':T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
await new Promise(r => srv.once('listening', r)); const b = await chromium.launch(), score = {};
for (const q of ['?power=a', '']) for (const [vw, vh, low] of [[390, 844], [390, 844, 1], [844, 390], [1440, 900]]){ const cx = await b.newContext({ viewport:{ width:vw, height:vh } }), pg = await cx.newPage(), errs = [], tag = `${q || 'no address'}, ${vw} x ${vh}${low ? ', from the ball' : ''}: `; pg.on('pageerror', e => errs.push(e.message));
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
    for (const want of [2, 6, 20, 40]){ const err = [], slip = []; for (let k = 0; k < trials; k++){ send('pointerdown', 0, 0); const full = out.full, sh = RTT_PUTT._pull(want).share; let L = 18 + sh * full * (1 + 0.12 * g()), at = 0; const tx = () => 1.2 * g();
          for (let i = 1; i <= 14; i++){ at = L * i / 14; send('pointermove', tx(), at + tx()); frame(); }
          const seen = [], pc = Math.round(sh * 100); for (let i = 0; i < 78; i++){ seen.push(Q.pow); const off = pc - Math.round(seen[Math.max(0, seen.length - 12)] * 100); if (i % 8 === 7 && off) at += Math.max(-12, Math.min(12, off / 100 * full)) + 2.5 * g(); send('pointermove', tx(), at + tx()); frame(); }
          for (let i = 0; i < 12; i++){ send('pointermove', tx(), at + tx()); frame(); } const held = pay(), roll = 6 * g(); for (let i = 1; i <= 3; i++){ send('pointermove', 0, at + roll * i / 3); frame(); } send('pointerup', 0, at + roll); if (Q.state === 'roll'){ err.push(Q.lastFt - want); slip.push(Q.lastFt - held); } reset(); frame(); }
      const rms = a => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length); out.rows.push({ want, rms:+rms(err).toFixed(2), slip:+rms(slip).toFixed(2), in1:Math.round(100 * err.filter(v => Math.abs(v) <= 1).length / trials), none:trials - err.length }); }
    performance.now = pn; window.requestAnimationFrame = raf; K.draw = draw; return out; }, [vw === 390 && !low ? TRIALS : 8, 4242, !!low]);
  score[(q ? 'live' : 'new') + vw + (low || '')] = r; const say = r.rows.map(o => `${o.want} ft: ${o.in1}% within 1 ft, off by ${o.rms}, the lift moves it ${o.slip}${o.none ? `, ${o.none} not struck` : ''}`).join(' | ');
  claim(r.on === !q && !errs.length, tag + `a full pull is ${r.full} px. ${say}` + (errs.length ? ' ' + errs[0] : ''));
  const f = await pg.evaluate(async () => { const P = RTT_PUTT._state().play, o = []; for (const p of [0.1, 0.5, 1]){ P.pow = p; o.push(RTT_PUTT._pull().ft); } P.pow = 0; return o; }); claim([0.1, 0.5, 1].every((p, i) => Math.abs(f[i] - (q ? p * P.MAX_FT : P.curveFt(p))) < 1e-9), tag + `10, 50 and 100% are ${f.map(v => v.toFixed(1)).join(', ')} ft`);
  if (low){ const dy = new Date(W.day + 'T12:00:00Z'), key = k => new Date(+dy + k * 864e5).toISOString().slice(0, 10), got = [];
    for (const [k, on] of [[-1, false], [0, true], [1, true]]){ await pg.evaluate(d => { RTT_PUTT.close(); const h = puttHost(); h.todayKey = () => d; RTT_PUTT.open(h, { go:'daily' }); }, key(k)); await ready(); got.push(await pg.evaluate(([d, on, old, now]) => { const S = RTT_PUTT._state(), P = S.play; P.pow = 1; const f = RTT_PUTT._pull(); P.pow = 0; return S.round.mode === 'pdaily' && S.round.day === d && !S.round.past && f.on === on && Math.abs(f.ft - (on ? now : old)) < 1e-9; }, [key(k), on, P.MAX_FT, top])); }
    claim(got.every(Boolean), tag + `the Daily Hole of ${key(-1)} has the old pull, ${key(0)} and after the new one`); }
  await cx.close(); }
// the switches, what a Daily makes of them, and the travel by where the thumb lands
for (const [q, want, day] of [['?power=a', [null, 0, 0, 202], [null, 'c']], ['?power=b', ['b', 1, 1, 360], [null, 'c']], ['', ['c', 1, 0, 202], [null, 'c']], ['?rel=0&fine=1', ['c', 0, 1, 202], [null, 'c']], ['?power=a&rel=1', [null, 1, 0, 202], [null, 'c']]]){ const cx = await b.newContext({ viewport:{ width:390, height:844 } }), pg = await cx.newPage(); await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort()); await pg.goto('http://127.0.0.1:' + srv.address().port + '/golf/' + q, { waitUntil:'domcontentloaded' }); await pg.waitForFunction(() => window.RTT_PUTT && window.RTT_PUTT_3D && window.RTT_PUTT_CAM && window.RTT_G3D && document.readyState === 'complete', null, { timeout:60000 }); await pg.waitForTimeout(1500);
  const got = await pg.evaluate(async W => { RTT_PUTT._camHold(true); openPutt(); const S = RTT_PUTT._state, say = () => { const p = RTT_PUTT._pull(), k = Object.keys(W.sets).find(k => W.sets[k].n === (p.set || {}).n) || null; return [k, p.rel, p.fine]; }, ready = async () => { for (let i = 0; i < 6000 && !(S().play && S().play.v3 && S().play.camNow); i++) await new Promise(r => setTimeout(r, 10)); };
    RTT_PUTT._level(1); await ready(); const o = { set:say(), px:[] }, cv = S().cv, r = cv.getBoundingClientRect(), ev = (t, y) => (t === 'pointermove' ? window : cv).dispatchEvent(new PointerEvent(t, { pointerId:1, pointerType:'touch', isPrimary:true, bubbles:true, clientX:r.x + 200, clientY:y, buttons:t === 'pointerup' ? 0 : 1 })); for (const u of [0.3, 0.5, 0.65]){ const y = r.y + r.height * u; ev('pointerdown', y); ev('pointermove', y + 40); o.px.push(Math.round(S().play.ci.full / S().dpr) - 18); o.hold = S().play.ci.hold; ev('pointermove', y + 2); ev('pointerup', y + 2); }
    o.day = []; for (const k of [-1, 0]){ const d = new Date(Date.parse(W.day + 'T12:00:00Z') + k * 864e5).toISOString().slice(0, 10); RTT_PUTT.close(); const h = puttHost(); h.todayKey = () => d; RTT_PUTT.open(h, { go:'daily' }); await ready(); o.day.push(S().round.mode === 'pdaily' && S().round.day === d ? say() : 'not the Daily'); } return o; }, W);
  claim(JSON.stringify(got.set) === JSON.stringify(want.slice(0, 3)) && got.hold === (want[2] ? W.hold : 380) && got.px[0] === want[3] && (want[0] === 'b' || got.px.every(v => v === want[3])), `${q || 'no address'}: set ${got.set[0] || 'a'}, release ${got.set[1]}, fine aim after ${got.hold} ms, a full pull is ${got.px.join(', ')} px from the top, the middle and the ball`);
  claim(JSON.stringify(got.day) === JSON.stringify([[null, 0, 0], ['c', 1, 0]]), `${q || 'no address'}: and a Daily takes no notice of the address`); await cx.close(); }
{ const n = score.new390.rows, l = score.live390.rows; const all = a => Math.round(a.slice(1).reduce((t, o) => t + o.in1, 0) / 3);
  // it is a thumb of dice: a figure off one length swings by ten in a hundred between runs, so the three longer putts are taken together
  claim(n[0].in1 >= l[0].in1 - 5 && all(n) >= all(l) - 16, `on a phone the made up thumb is as good with it as with the old pull: within a foot on ${n[0].in1}% of taps (${l[0].in1}%) and ${all(n)}% of the rest (${all(l)}%)`); claim(n.every(o => o.slip < 0.6), 'and the lift hardly moves it'); }
await b.close(); srv.close(); console.log(bad ? `\n${bad} failed` : '\nall passed'); process.exit(bad ? 1 : 0);
