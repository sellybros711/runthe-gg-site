#!/usr/bin/env node
/* THE AIM LINE GROWS WITH THE PULL, FADES AT ITS FAR END, AND A BETTER PUTTER SHOWS MORE OF IT (golf/putt/putt.js aimNow).
 *
 *   node golf/check-putt-aim.mjs                  serves the repo itself
 *   node golf/check-putt-aim.mjs --shots <dir>    and keeps a picture of every pull it makes
 *
 * What is held here:
 *  - the line is a longer one for every harder pull, for every putter, on a hole from every world;
 *  - the one table (AIM_SHOWN) rises with the putter, and the line is that share of the roll the pull is worth;
 *  - on level carpet its end is where the ball is at that share of its roll, and it never says the ball goes where it does not;
 *  - the fade runs to nothing, on the page's own pixels as well as in the sum;
 *  - drawing a line changes no putt: the same strike rests in the same place before and after, and with a look that never stops it;
 *  - on the page, with a mouse and a thumb at three screens, the line follows a real pull, and a guest gets the starter's.
 */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execSync } from 'node:child_process'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), P = require('./putt/putt.js');
const ROOT = path.resolve(new URL('..', import.meta.url).pathname), si = process.argv.indexOf('--shots'), SHOTS = si > 0 ? process.argv[si + 1] : null;
let bad = 0; const claim = (ok, t) => { console.log((ok ? '  ok   ' : '  FAIL ') + t); if (!ok) bad++; };
const KINDS = [['starter', 0, null], ['tier 1', 1, null], ['tier 2', 2, null], ['tier 3', 3, null], ['Scope', 2, 'scope']].map(k => [k[0], P.aimShare(k[1], k[2])]);
const TOP = P.curveFt(1);   // the longest putt a pull can ask for
const end = L => L[L.length - 1][2];

console.log('\n1. the table and the fade');
claim(KINDS.every((k, i) => k[1] > 0 && k[1] <= 1 && (!i || k[1] > KINDS[i - 1][1])), 'a better putter shows more: ' + KINDS.map(k => k[0] + ' ' + Math.round(k[1] * 100) + '%').join(', '));
{ const f = Array.from({ length:101 }, (_, i) => P.aimFade(i / 100)); claim(f[0] === 1 && f[100] === 0 && f.every((v, i) => !i || v <= f[i - 1]) && f[70] > 0.2 && f[70] < 0.8, `whole at the ball, ${f[70].toFixed(2)} at seven tenths, nothing at the end`); }

console.log('\n2. the length is the pull');
{ const holes = []; for (const t of ['main', 'members']) for (let n = 5; n <= P.TOURS[t].levels.length; n += 18) holes.push([t, n, P.buildLevel(n, t)]);
  for (const [name, share] of KINDS){ let lines = 0, dips = 0, full = 0, all = 0; for (const [, , C] of holes) for (const da of [-0.4, 0, 0.4]){ const a = Math.atan2(C.cup[1] - C.tee[1], C.cup[0] - C.tee[0]) + da; let was = 0, dip = false; lines++;
      for (let ft = 2; ft <= TOP; ft += 4){ const L = end(P.aimRoll(C, C.tee[0], C.tee[1], a, ft, 0, false)) * share; all++; if (L > ft * share * 0.97) full++; if (L < was - 0.05) dip = true; was = L; } if (dip) dips++; }
    // a hill can turn a soft putt back and let a hard one over, so a few lines may stop with the ball
    claim(dips <= lines * 0.03 && full > all * 0.8, `${name}: a harder pull is a longer line on ${lines - dips} of ${lines} lines, and ${Math.round(100 * full / all)}% are not cut short by a hill`); } }
{ const C = P.finishCourse({ bounds:[-60, -60, 60, 60], comps:[], stimp:9, cup:[30, -58], cupR:P.CUP_R, matFn:() => P.M.GREEN }); let off = 0, was = 0, up = true;
  for (let ft = 1; ft <= TOP; ft++) for (const [, share] of KINDS){ const L = P.aimRoll(C, 0, 40, -Math.PI / 2, ft, 0, false), q = P.aimAt(L, end(L) * share), v = P.speedFor(C, ft), r = P.simulate(C, 0, 40, 0, -v, 0); off = Math.max(off, Math.abs((40 - q[1]) - share * (40 - r.rest[1]))); if (share === 1){ up = up && 40 - q[1] > was; was = 40 - q[1]; } }
  claim(up && off < 0.1, `on level carpet the end is that share of the real roll, to ${off.toFixed(3)} ft, and every foot more is longer`);
  const W = P.finishCourse({ bounds:[-60, -60, 60, 60], comps:[], stimp:10, cup:[50, 50], cupR:P.CUP_R, matFn:() => P.M.GREEN, walls:[[-20, 0, 20, 12, 0, 0.7]] }), a = -Math.PI / 2, v = P.speedFor(W, 30), S = P.simulate(W, 0, 15, 0, -v, 0), B = P.aimRoll(W, 0, 15, a, 30, 0, true), N = P.aimRoll(W, 0, 15, a, 30, 0, false), near = q => Math.min(...S.pts.map(p => Math.hypot(p[0] - q[0], p[1] - q[1])));
  claim(near(P.aimAt(B, end(B))) < 0.1 && Math.abs(P.aimAt(B, end(B))[0]) > 2, 'the Bank Shot Putter\'s line comes off a wall where the ball does'); const q = P.aimAt(N, 20); claim(Math.abs(q[0]) < 0.1 && q[2] === 1 && P.aimAt(N, 5)[2] === 0, 'any other putter\'s runs straight on from the wall, faint'); }

console.log('\n3. the putt is not touched');
{ const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'golf/putt/routes.json'))); let n = 0, diff = 0; for (const key of Object.keys(R)){ const m = /^(main|members):(\d+)$/.exec(key); if (!m || +m[2] % 7 !== 3) continue; const C = P.buildLevel(+m[2], m[1]), [a, ft, t] = R[key][0], v = P.speedFor(C, ft), go = l => { const r = P.simulate(C, C.tee[0], C.tee[1], Math.cos(a) * v, Math.sin(a) * v, t, l); return JSON.stringify([r.rest, r.t, r.holed, r.water, r.out, r.ev, r.pts]); };
    const was = go(); P.aimRoll(C, C.tee[0], C.tee[1], a, ft, t, n % 2 === 0); n++; if (go() !== was || go(() => false) !== was) diff++; } claim(n > 50 && !diff, `${n} recorded putts roll the same, point for point, with a line drawn and without`); }

console.log('\n4. on the page');
let chromium; try { ({ chromium } = await import('playwright')); } catch (e) { ({ chromium } = await import(execSync('npm root -g').toString().trim() + '/playwright/index.mjs')); }
const T = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.png':'image/png', '.css':'text/css', '.svg':'image/svg+xml', '.webp':'image/webp', '.woff2':'font/woff2' };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT)){ r.writeHead(403); return r.end(); } if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type':T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
await new Promise(r => srv.once('listening', r)); const b = await chromium.launch();
for (const [vw, vh, putter, reach, perk] of [[390, 844, null, 0, null], [390, 844, 'stock', 0, null], [390, 844, 'counter', 2, null], [390, 844, 'goldplated', 3, null], [390, 844, 'scope', 2, 'scope'], [390, 844, 'bank', 2, 'bank'], [844, 390, 'goldplated', 3, null], [1440, 900, 'counter', 2, null]]){
  const touch = vw < 1000, cx = await b.newContext({ viewport:{ width:vw, height:vh }, hasTouch:touch, isMobile:touch }), pg = await cx.newPage(), errs = [], tag = `${vw} x ${vh}, ${putter || 'guest'}: `; pg.on('pageerror', e => errs.push(e.message));
  await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort()); await pg.goto('http://127.0.0.1:' + srv.address().port + '/golf/', { waitUntil:'domcontentloaded' }); await pg.waitForFunction(() => window.RTT_PUTT && window.RTT_PUTT_3D && window.RTT_PUTT_CAM && window.RTT_G3D && document.readyState === 'complete', null, { timeout:60000 }); await pg.waitForTimeout(1500);
  const n = putter ? 2 : 1, h = await pg.evaluate(([id, n]) => { RTT_PUTT._camHold(true); if (id){ localStorage.setItem('bag_ppt_v1@aim', JSON.stringify({ v:2, tours:{ main:{ lv:2, best:{ 1:2 }, ace:{}, paid:{}, wpaid:{} } } })); sbUser = { id:'aim' }; sbUsername = 'aim'; sbSignedIn = () => true; const s = coinState(); s.owned['pu:' + id] = 1; coinSave(s); S.look.putter = id; }
    const h = puttHost(), now = h.putterNow(); openPutt(); RTT_PUTT._level(n); return { id:now.id, reach:h.putter(), txt:(h.putters().find(p => p.id === (id || 'stock')) || {}).txt || '' }; }, [putter, n]);
  const want = P.aimShare(reach, perk); claim(h.id === (putter || 'stock') && h.reach === reach && h.txt.includes(want === 1 ? 'the whole putt' : Math.round(want * 100) + '% of the putt'), tag + `the closet says so (${h.txt})`);
  await pg.waitForFunction(() => { const S = RTT_PUTT._state(), P = S && S.play; return S && S.screen === 'play' && P && P.v3 && P.camNow; }, null, { timeout:120000 });
  const frames = k => pg.evaluate(async k => { for (let i = 0; i < k; i++) await new Promise(r => requestAnimationFrame(r)); }, k), calm = () => pg.evaluate(async () => { const f = () => new Promise(r => requestAnimationFrame(r)), at = () => { const P = RTT_PUTT._state().play, c = P.v3.pc, A = P.aimLn || {}; return [c.yaw * 40, c.pitch * 40, ...c.e, A.len || 0, P.aimAng * 40]; }; let a = at(), n = 0; const end = performance.now() + 60000; while (n < 5 && performance.now() < end){ await f(); const q = at(); n = q.every((v, i) => Math.abs(v - a[i]) < 0.004) ? n + 1 : 0; a = q; } });
  await pg.waitForTimeout(3000); await calm();
  const at = await pg.evaluate(() => { const r = document.querySelector('.pt-stage').getBoundingClientRect(); return [r.x + r.width * 0.55, r.y + r.height * 0.5]; }), cdp = touch ? await cx.newCDPSession(pg) : null;
  const go = (k, x, y) => cdp ? cdp.send('Input.dispatchTouchEvent', { type:k === 'down' ? 'touchStart' : k === 'up' ? 'touchEnd' : 'touchMove', touchPoints:k === 'up' ? [] : [{ x, y }] }) : k === 'down' ? pg.mouse.move(x, y).then(() => pg.mouse.down()) : k === 'up' ? pg.mouse.up() : pg.mouse.move(x, y);
  await go('down', at[0], at[1]); const room = Math.min(vh - at[1] - 16, 220), out = [];
  for (const u of [0.3, 0.45, 0.6, 0.8, 1]){ await go('move', at[0], at[1] + room * u); await frames(2); await calm(); out.push(await pg.evaluate(() => { const P = RTT_PUTT._state().play; return [P.pow, P.aimLn.len, P.aimLn.p.share, P.aimLn.pts[P.aimLn.pts.length - 1][2] * P.aimLn.p.share, P.aimLn.p.bank, P.aimLn.ft - RTT_PUTT._pull().ft]; }));
    if (SHOTS){ fs.mkdirSync(SHOTS, { recursive:true }); await pg.screenshot({ path:path.join(SHOTS, `${vw}-${putter || 'guest'}-${Math.round(u * 100)}.png`) }); } }
  claim(out.every((o, i) => o[2] === want && o[4] === (perk === 'bank') && Math.abs(o[5]) < 1e-3 && Math.abs(o[1] - o[3]) < 0.1 && (!i || (o[0] > out[i - 1][0] && o[1] > out[i - 1][1]))), tag + `the line grows with the ${touch ? 'thumb' : 'mouse'}: ` + out.map(o => `${Math.round(o[0] * 100)}% is ${o[1].toFixed(1)} ft`).join(', '));
  // a thumb that shakes a pixel: the number holds, and the line with it, and it is the putt he is then given
  const still = await pg.evaluate(() => RTT_PUTT._state().play.pow), lens = []; for (let i = 0; i < 12; i++){ await go('move', at[0], at[1] + room + (i % 2 ? 1 : -1)); await frames(1); lens.push(await pg.evaluate(() => [RTT_PUTT._state().play.pow, RTT_PUTT._state().play.aimLn.len])); }
  const span = k => Math.max(...lens.map(l => l[k])) - Math.min(...lens.map(l => l[k])); claim(span(1) < 0.12 && Math.abs(lens[11][0] - still) < 0.012, tag + `a thumb shaking a pixel moves the line ${span(1).toFixed(2)} ft`); const held = await pg.evaluate(() => RTT_PUTT._pull().ft);
  // the strength it is painted at, off the page's own canvas calls: strongest near the ball, next to nothing at the end
  const ink = await pg.evaluate(async () => { const c = CanvasRenderingContext2D.prototype, d = Object.getOwnPropertyDescriptor(c, 'fillStyle'), seen = []; Object.defineProperty(c, 'fillStyle', { configurable:true, get:d.get, set(v){ const m = /^rgba\((?:255,255,255|255,211,106),([\d.]+)\)$/.exec(v); if (m && /camLine/.test(new Error().stack)) seen.push(+m[1]); d.set.call(this, v); } }); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); Object.defineProperty(c, 'fillStyle', d); return [Math.max(...seen), Math.min(...seen), seen.length]; });
  claim(ink[2] > 3 && ink[0] > 0.9 && ink[1] < 0.2, tag + `painted from ${ink[0]} down to ${ink[1]}`);
  await go('up', at[0], at[1] + room); await frames(2); const s = await pg.evaluate(() => RTT_PUTT._state().play.strokes), hit = await pg.evaluate(() => RTT_PUTT._state().play.lastFt); claim(s === 1 && Math.abs(hit - held) < 0.6 && !errs.length, tag + `let go, it is struck at what the line said (${held.toFixed(1)} ft, hit ${hit.toFixed(1)}), and nothing thrown` + (errs.length ? ': ' + errs[0] : '')); await cx.close(); }
await b.close(); srv.close(); console.log(bad ? `\n${bad} failed` : '\nall passed'); process.exit(bad ? 1 : 0);
