#!/usr/bin/env node
/* THE WALK FROM BEHIND HIM, a test behind ?walk=b (golf/putt/trail.js slices3, cam3d.js walk, putt.js WALKT).
 *
 *   node golf/check-putt-walk.mjs            the switch, six trails, everything on them, a gym
 *   node golf/check-putt-walk.mjs --all      and every trail of World 1 and World 31 walked with the stick to its arch
 *   node golf/check-putt-walk.mjs --shots <dir>
 *
 * It serves the repo itself. What is held here:
 *  - without the switch a walk is the picture from above it always was, with no canvas of the camera's on the page;
 *  - with it, up on the stick is away from the camera, whichever way that is, and he reaches the arch and the hole opens;
 *  - every kind of thing on the trail still answers: coins out of a chest, the golden ball, a key and its gate, a breakable,
 *    the local, the secret way in, a gym's rooms by step or by tap, and each stands on the screen where it stands on the ground;
 *  - the camera turns calmly, and the Look round dial and Behind me work;
 *  - a walk opened to look at (&to=N) keeps nothing.
 */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execSync } from 'node:child_process';
let chromium; try { ({ chromium } = await import('playwright')); } catch (e) { ({ chromium } = await import(execSync('npm root -g').toString().trim() + '/playwright/index.mjs')); }
const ROOT = path.resolve(new URL('..', import.meta.url).pathname), ALL = process.argv.includes('--all'), si = process.argv.indexOf('--shots'), SHOTS = si > 0 ? process.argv[si + 1] : null;
const T = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.png':'image/png', '.css':'text/css', '.svg':'image/svg+xml', '.webp':'image/webp', '.woff2':'font/woff2' };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT)){ r.writeHead(403); return r.end(); } if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type':T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
await new Promise(r => srv.once('listening', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/golf/';
let bad = 0; const claim = (ok, t) => { console.log((ok ? '  ok   ' : '  FAIL ') + t); if (!ok) bad++; }, b = await chromium.launch();
async function page(q, vw = 390, vh = 844){ const touch = vw < 1000, cx = await b.newContext({ viewport:{ width:vw, height:vh }, hasTouch:touch, isMobile:touch }), pg = await cx.newPage(); pg.errs = [];
  pg.on('pageerror', e => pg.errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) pg.errs.push(m.text()); });
  await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort()); await pg.goto(base + q, { waitUntil:'domcontentloaded' });
  await pg.waitForFunction(() => window.RTT_PUTT && window.RTT_PUTT_LAND && window.RTT_PUTT_CAM && window.RTT_G3D && window.openPutt && document.readyState === 'complete', null, { timeout:60000 }); await pg.waitForTimeout(1500); await signIn(pg, 'walk3', 5);
  await pg.evaluate(() => { const zz = window.zz = q => new Promise(r => setTimeout(r, q));
    // open the walk to hole n, as a player who has got that far
    window.goTrail = async n => { window.zzTo = n; const best = {}; for (let i = 1; i < n; i++) best[i] = 2; localStorage.setItem('bag_ppt_v1@walk3', JSON.stringify({ v:2, tours:{ main:{ lv:n, best, ace:{}, paid:{}, wpaid:{} } } })); if (!RTT_PUTT._state()) openPutt(); await zz(100); RTT_PUTT._walkTo(n - 1); for (let i = 0; i < 1200 && !RTT_PUTT._trail(); i++) await zz(50); return !!RTT_PUTT._trail(); };
    // hold the stick toward a point on the ground, as the screen has it
    window.toward = (t, x, y) => { const q = t.pos(), c = t.cam3(), L = Math.hypot(x - q[0], y - q[1]) || 1, dx = (x - q[0]) / L, dy = (y - q[1]) / L, C = Math.cos(c.yaw), S = Math.sin(c.yaw); t.stick(-dx * S + dy * C, -(dx * C + dy * S)); return L; };
    // the camera moves by frames, so a slow runner needs longer than a clock would give it: wait until it has stopped
    window.camRest = async t => { const at = () => { const c = t.cam3(); return [c.yaw * 20, ...c.e]; }, f = () => new Promise(r => requestAnimationFrame(r)); let a = at(), n = 0; const end = performance.now() + 60000; while (n < 6 && performance.now() < end){ await f(); const q = at(); n = q.every((v, i) => Math.abs(v - a[i]) < 0.01) ? n + 1 : 0; a = q; } };
    window.toArch = async () => { const t = RTT_PUTT._trail(), P = t.plan(), pp = P.path, end = performance.now() + 120000; let i = 0, last = null, st = 0, py = null, pt = 0, turn = 0;
      while (performance.now() < end && RTT_PUTT._trail() === t){ const q = t.pos(); while (i < pp.length - 1 && Math.hypot(pp[i][0] - q[0], pp[i][1] - q[1]) < 1.6) i++; if (i < pp.length - 1) toward(t, pp[i][0], pp[i][1]); else toward(t, P.arch.x, -1);
        const y = t.cam3().yaw, now = performance.now(); if (py != null) turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(y - py), Math.cos(y - py))) / (now - pt) * 57296); py = y; pt = now; await zz(60); const e = t.pos(); st = last && Math.hypot(e[0] - last[0], e[1] - last[1]) < 0.02 ? st + 1 : 0; last = e; if (st > 80) return { stuck:e, turn }; if (e[1] < 1) break; }
      for (let k = 0; k < 400 && RTT_PUTT._trail(); k++) await zz(50); await zz(400); for (let k = 0; k < 300 && RTT_PUTT._state().screen !== 'play' && !RTT_PUTT._keeperBlocks(window.zzTo); k++) await zz(50); // the last hole of a world asks for its gatekeeper's gym first, as it does from above: the arch answers with that sheet
      const kp = RTT_PUTT._keeperBlocks(window.zzTo); return { hole:RTT_PUTT._state().screen === 'play' || !!(kp && !RTT_PUTT._trail()), keeper:!!kp, turn }; }; }); return pg; }
const signIn = (pg, id, lv) => pg.evaluate(([id, lv]) => { const best = {}; for (let n = 1; n < lv; n++) best[n] = 2; localStorage.setItem('bag_ppt_v1@' + id, JSON.stringify({ v:2, tours:{ main:{ lv, best, ace:{}, paid:{}, wpaid:{} } } })); sbUser = { id }; sbUsername = id; sbSignedIn = () => true; }, [id, lv]);
const shot = async (pg, n) => { if (SHOTS){ fs.mkdirSync(SHOTS, { recursive:true }); await pg.screenshot({ path:path.join(SHOTS, n + '.png') }); } }, clean = pg => claim(!pg.errs.length, 'nothing thrown' + (pg.errs.length ? ': ' + pg.errs.slice(0, 3).join(' | ') : ''));

console.log('\n1. without the switch');
{ const pg = await page(''); await pg.evaluate(() => goTrail(5)); await pg.waitForTimeout(800); claim(await pg.evaluate(() => !RTT_PUTT._trail().cam3() && !document.querySelector('.pp-trail .pt-gl, .pp-look3, .pt-cam')), 'the walk is seen from above, with none of the test on it'); clean(pg); await pg.context().close(); }

console.log('\n2. what is on a trail');
{ const pg = await page('?walk=b&bar=0');
  for (const n of [5, 6, 545, 546]){ await pg.evaluate(n => goTrail(n), n); await pg.waitForTimeout(500);
    const r = await pg.evaluate(async n => { const t = RTT_PUTT._trail(), P = t.plan(), out = { cam:!!t.cam3(), got:{}, off:[] }, V = t.view(), order = ['key', 'brk', 'golden', 'trinket', 'part', 'life', 'chest'], tr0 = JSON.stringify((JSON.parse(localStorage.getItem('bag_ppt_v1@walk3') || localStorage.getItem('bag_ppt_v1') || '{}')).trail || {});
      for (const k of order) for (const it of t.items().filter(i => i.k === k)){ let ok = false;
        // from each side of it: the first where he can stand
        for (const [ax, ay] of [[0, 4], [4, 0], [-4, 0], [0, -4], [3, 3], [-3, 3]]){ if (t.blocked(it.x + ax, it.y + ay)) continue; t.warp(it.x + ax, it.y + ay); await zz(250); const e = performance.now() + 4000; while (performance.now() < e && !it.done){ toward(t, it.x, it.y); await zz(50); } t.stick(0, 0); if (it.done){ ok = true; break; } }
        out.got[k] = (out.got[k] || 0) + (ok ? 1 : 0); if (!ok) out.off.push(k + ' at ' + it.x.toFixed(1) + ',' + it.y.toFixed(1)); }
      await zz(1500); out.out = t.items().filter(i => i.k === 'coin' && i.out).length; const npc = t.items().find(i => i.k === 'npc'); if (npc){ t.warp(npc.x + (npc.x < P.near(npc.x, npc.y)[0] ? 2.6 : -2.6), npc.y); await zz(500); const bub = document.querySelector('[data-bub]'), r = bub.getBoundingClientRect(); out.npc = !bub.hidden && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight; }
      if (P.secret){ t.warp(P.secret.x, P.secret.y); await zz(600); out.secret = !!P.secret.inside; } return out; }, n);
    claim(r.cam && !r.off.length && r.out > 0, `the walk to hole ${n}: walked into, everything on it answers (${Object.entries(r.got).map(q => q.join(' ')).join(', ')}, ${r.out} coins out of the chest)${r.off.length ? ', NOT ' + r.off.join(', ') : ''}`); claim(r.npc !== false, 'the local speaks, and the words are on the screen'); if (r.secret != null) claim(r.secret, 'the secret way in is offered'); await shot(pg, 'things-' + n); await pg.evaluate(() => { RTT_PUTT.close(); return zz(200); }); }
  clean(pg); await pg.context().close(); }

console.log('\n3. looking round');
{ const pg = await page('?walk=b&bar=0&to=5'); await pg.waitForFunction(() => RTT_PUTT._trail && RTT_PUTT._trail(), null, { timeout:60000 }); await pg.waitForTimeout(1200); const yaw = () => pg.evaluate(() => RTT_PUTT._trail().cam3().yaw), y0 = await yaw(), B = await (await pg.$('.pp-look3 [data-look]')).boundingBox();
  claim(B.height >= 44 && B.x >= 0 && B.x + B.width <= 390, 'the dial is on the screen and big enough to hold'); const p0 = await pg.evaluate(() => RTT_PUTT._trail().pos()); await pg.mouse.move(B.x + 90, B.y + 20); await pg.mouse.down(); await pg.mouse.move(B.x + 10, B.y + 20, { steps:6 }); await pg.waitForTimeout(500); await pg.mouse.up(); const y1 = await yaw(), p1 = await pg.evaluate(() => RTT_PUTT._trail().pos());
  claim(Math.abs(y1 - y0) > 0.3 && Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) < 0.05, `it turns the view (${Math.round(Math.abs(y1 - y0) * 57.3)} degrees) and he stands still`); await pg.waitForTimeout(700); claim(Math.abs(await yaw() - y1) < 0.05, 'the view stays where it was put'); await shot(pg, 'looked'); await pg.click('.pp-look3 [data-behind]'); await pg.waitForTimeout(1200); await pg.evaluate(() => camRest(RTT_PUTT._trail())); claim(Math.abs(await yaw() - y0) < 0.2, 'Behind me brings it back');
  const kept = await pg.evaluate(async () => { const t = RTT_PUTT._trail(), g = t.items().find(i => i.k === 'golden'), snap = JSON.stringify({ ...localStorage }).replace(/"[^"]*(time|ts|seen)[^"]*":"[^"]*"/g, ''); if (g){ t.warp(g.x, g.y); await zz(1500); } return !!(g && g.done) && JSON.stringify({ ...localStorage }).indexOf('"trail\\":{\\"main') < 0; }); claim(kept, 'a find on a walk opened with &to= is shown and not kept'); clean(pg); await pg.context().close(); }

console.log('\n3b. the switch, and no graphics card');
{ const pg = await page('?walk=b&to=5'); await pg.waitForFunction(() => RTT_PUTT._trail && RTT_PUTT._trail(), null, { timeout:60000 }); await pg.waitForTimeout(800); const at = await pg.evaluate(async () => { const t = RTT_PUTT._trail(), q = t.plan().path[12]; t.warp(q[0], q[1]); document.querySelector('.pt-cam [data-w=""]').click(); for (let i = 0; i < 400 && (!RTT_PUTT._trail() || RTT_PUTT._trail() === t); i++) await zz(50); await zz(300); const u = RTT_PUTT._trail(), p = u.pos(), r = { today:!u.cam3(), d:Math.hypot(p[0] - q[0], p[1] - q[1]) }; document.querySelector('.pt-cam [data-w="b"]').click(); for (let i = 0; i < 400 && (!RTT_PUTT._trail() || RTT_PUTT._trail() === u); i++) await zz(50); await zz(300); r.back = !!RTT_PUTT._trail().cam3(); return r; });
  claim(at.today && at.back && at.d < 1, 'Behind and Today swap on the same trail, and he stays where he was'); clean(pg); await pg.context().close(); }
{ const cx = await b.newContext({ viewport:{ width:390, height:844 }, hasTouch:true, isMobile:true }), pg = await cx.newPage(), er = []; pg.on('pageerror', e => er.push(e.message)); await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort()); await pg.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(k, o){ return /webgl/.test(k) ? null : g.call(this, k, o); }; }); await pg.goto(base + '?walk=b&bar=0&to=5'); await pg.waitForFunction(() => window.RTT_PUTT && RTT_PUTT._trail && RTT_PUTT._trail(), null, { timeout:90000 }); claim(await pg.evaluate(() => !RTT_PUTT._trail().cam3()) && !er.length, 'with no WebGL the walk is the one from above, and nothing is thrown'); await cx.close(); }

console.log('\n4. a gym on the way');
{ const pg = await page('?walk=b&bar=0'); let n = 0; for (const q of [9, 549]){ const has = await pg.evaluate(async q => { await goTrail(q); return !!RTT_PUTT._trail().gym(); }, q); if (!has){ claim(false, 'no gym on the walk to hole ' + q); continue; } n++;
    const r = await pg.evaluate(async () => { const t = RTT_PUTT._trail(), G = t.plan().gym; t.warp(G.ax, G.ay + 3); await zz(300); const e = performance.now() + 5000; while (performance.now() < e && !t.gym().in){ toward(t, G.ax, G.ay - 1.5); await zz(50); } t.stick(0, 0); await zz(1500); await camRest(t); const g = t.gym(), Q = G.Q, R = t.gymRects(), off = []; let corner = 0;
      const c = t.scr; [[G.x0, G.y0], [G.x0 + G.w, G.y0], [G.x0, G.y0 + G.d], [G.x0 + G.w, G.y0 + G.d]].forEach(q => { const p = c(q[0], q[1], 0.45); if (p[0] < 0 || p[0] > innerWidth || p[1] < 0 || (R.panel && R.panel.top > innerHeight * 0.4 && p[1] > R.panel.top)) corner++; });
      // a tap in the middle of a tile is a tap on that tile
      for (let i = 0; i < Q.W * Q.H; i++){ const w = t.gymXY(i), p = c(w[0], w[1], 0.45), q = t.ground(p[0], p[1]); if (Math.hypot(q[0] - w[0], q[1] - w[1]) > 0.05) off.push(i); }
      const s0 = JSON.stringify(g.s); for (const d of [0, 1, 3, 0, 2]){ for (let k = 0; k < 40 && t.gymBusy(); k++) await zz(50); t.gymStep(d); await zz(250); } for (let k = 0; k < 40 && t.gymBusy(); k++) await zz(50); const moved = JSON.stringify(g.s) !== s0; return { in:g.in, off:off.length, corner, moved, kind:G.G && G.G.kind || g.G.kind }; });
    claim(r.in && !r.corner, `hole ${q}'s gym (${r.kind}): walked into at its gate, and the whole room is clear of the panel${r.in && !r.corner ? '' : ` (in ${r.in}, ${r.corner} corners off)`}`); claim(!r.off, 'a tap on a tile lands on that tile'); claim(r.moved, 'he steps in it'); await shot(pg, 'gym-' + q); await pg.evaluate(async () => { RTT_PUTT._trail().gymLeave(); await zz(1500); }); claim(await pg.evaluate(() => !RTT_PUTT._trail().gym().in), 'Leave lets him out'); await pg.evaluate(() => { RTT_PUTT.close(); return zz(200); }); }
  clean(pg); await pg.context().close(); }

console.log('\n5. walked with the stick to the arch');
{ const pg = await page('?walk=b&bar=0'), L = ALL ? [...Array(17).keys()].map(i => i + 2).concat([...Array(17).keys()].map(i => i + 542)) : [2, 18, 548]; let worst = 0; const fail = [];
  for (const n of L){ const r = await pg.evaluate(async n => { await goTrail(n); const c = !!RTT_PUTT._trail().cam3(), q = await toArch(); q.cam = c; RTT_PUTT.close(); await zz(200); return q; }, n); worst = Math.max(worst, r.turn); if (!r.cam || !r.hole) fail.push(n + (r.stuck ? ' stuck at ' + r.stuck.map(v => v.toFixed(1)) : '')); }
  claim(!fail.length, `${L.length} trails end at their hole, or at the gatekeeper it asks for${fail.length ? ', NOT ' + fail.join(', ') : ''}`); claim(worst < 60, `the camera never turns faster than ${Math.round(worst)} degrees a second by itself`); clean(pg); await pg.context().close(); }

await b.close(); srv.close(); console.log(bad ? `\n${bad} failed` : '\nall good'); process.exit(bad ? 1 : 0);
