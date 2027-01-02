#!/usr/bin/env node
/* A SLOPE IS DRAWN AS A SLOPE, AND A BRIDGE LANDS ON THE FLOOR (golf/putt/cam3d.js, behind the ball).
 *
 *   node golf/check-putt-slopes.mjs              every hole of every tour, a few minutes
 *   node golf/check-putt-slopes.mjs --only main:90,main:18
 *   node golf/check-putt-slopes.mjs --root <dir> the same questions of another checkout (one from before RTT_PUTT._deckAt needs _pieces:drawPieces added to its export)
 *
 * The owner, 2026-12-29: "Slopes need to be smooth and the bridge is not landing flat on the floor it is above it." It reads the
 * finished mesh, not the functions that made it, and builds each hole without its land, which nothing here stands on. What is held:
 *  - the carpet is drawn at the height of the physics' own field, everywhere, and the ball is drawn at the height of the carpet;
 *  - a ramp lane rises from one floor to the next exactly where the physics' ridge does, with no step in it, and so do its rails;
 *  - a river that runs down a level is one line from its top to its foot;
 *  - a jump's ramp is one plane, from the carpet at its foot to the height the ball leaves its lip at, with the ball on it;
 *  - a bridge that is down rests on the floor at all four corners, with the ball on its deck.
 */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execSync } from 'node:child_process';
let chromium; try { ({ chromium } = await import('playwright')); } catch (e) { ({ chromium } = await import(execSync('npm root -g').toString().trim() + '/playwright/index.mjs')); }
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const ROOT = arg('--root') ? path.resolve(arg('--root')) : path.resolve(new URL('..', import.meta.url).pathname), ONLY = arg('--only') && arg('--only').split(',');
const T = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.png':'image/png', '.css':'text/css', '.svg':'image/svg+xml', '.webp':'image/webp', '.woff2':'font/woff2' };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT)){ r.writeHead(403); return r.end(); } if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type':T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
await new Promise(r => srv.once('listening', r));
let bad = 0; const claim = (ok, t) => { console.log((ok ? '  ok   ' : '  FAIL ') + t); if (!ok) bad++; };
const b = await chromium.launch(), pg = await (await b.newContext({ viewport:{ width:390, height:844 } })).newPage();
const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort()); await pg.goto('http://127.0.0.1:' + srv.address().port + '/golf/', { waitUntil:'domcontentloaded' });
await pg.waitForFunction(() => window.RTT_PUTT && window.RTT_PUTT_3D && window.RTT_PUTT_CAM && document.readyState === 'complete', null, { timeout:60000 }); await pg.waitForTimeout(1500);
const jobs = (await pg.evaluate(() => { openPutt(); window.RTT_PUTT_LAND = null; const o = []; for (const t of Object.keys(RTT_PUTT.TOURS)) RTT_PUTT.TOURS[t].levels.forEach((l, i) => o.push([t, i + 1])); return o; })).filter(j => !ONLY || ONLY.includes(j.join(':')));

await pg.evaluate(() => { window.slopeHole = function(t, n){
  const P = RTT_PUTT, M = P.M, C = P.buildLevel(n, t), V = RTT_PUTT_CAM.render(C), CARP = 0.95, EPS = 0.015, NEAR = 0.05, out = { name:C.name, lanes:0, rivers:0, jumps:0, bridges:0, bad:[] }, F = C.field, K = V.K;
  const say = (k, s) => out.bad.push([k, s]);
  // the carpet's own quads, by the eighth of a foot they lie over
  const f = V.gm.f, cs = 0.125, X0 = V.carpet.x, Y0 = V.carpet.y, NX = V.carpet.w, at = new Int32Array(NX * V.carpet.h).fill(-1);
  for (let q = V.landN; q < V.gm.n; q++){ const o = q * 16, i0 = Math.round((f[o] - X0) / cs), i1 = Math.round((f[o + 8] - X0) / cs), j0 = Math.round((f[o + 1] - Y0) / cs), j1 = Math.round((f[o + 9] - Y0) / cs); for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) at[j * NX + i] = o; }
  const carpet = (x, y) => { const q = at[Math.floor((y - Y0) / cs) * NX + Math.floor((x - X0) / cs)]; if (q == null || q < 0) return null; const u = (x - f[q]) / (f[q + 8] - f[q]), v = (y - f[q + 1]) / (f[q + 9] - f[q + 1]); return (f[q + 2] * (1 - u) + f[q + 6] * u) * (1 - v) + (f[q + 14] * (1 - u) + f[q + 10] * u) * v; };
  // the top of what stands on it (a ramp, a rail) at a point: the highest face over it, off the solids in a box
  const tops = (x0, y0, x1, y1) => { const s = V.sol.f, L = []; for (let q = 0; q < V.sol.n; q++){ const o = q * 16; const xs = [s[o], s[o + 4], s[o + 8], s[o + 12]], ys = [s[o + 1], s[o + 5], s[o + 9], s[o + 13]]; if (Math.max(...xs) < x0 || Math.min(...xs) > x1 || Math.max(...ys) < y0 || Math.min(...ys) > y1 || Math.max(...xs) - Math.min(...xs) > 90) continue; L.push(o); }
    const tri = (x, y, a, b, c) => { const d = (s[b] - s[a]) * (s[c + 1] - s[a + 1]) - (s[c] - s[a]) * (s[b + 1] - s[a + 1]); if (Math.abs(d) < 1e-7) return -1e9; const u = ((x - s[a]) * (s[c + 1] - s[a + 1]) - (s[c] - s[a]) * (y - s[a + 1])) / d, v = ((s[b] - s[a]) * (y - s[a + 1]) - (x - s[a]) * (s[b + 1] - s[a + 1])) / d; return u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6 ? -1e9 : s[a + 2] + u * (s[b + 2] - s[a + 2]) + v * (s[c + 2] - s[a + 2]); };
    return (x, y) => { let z = -1e9; for (const o of L) z = Math.max(z, tri(x, y, o, o + 4, o + 8), tri(x, y, o, o + 8, o + 12)); return z; }; };
  // a line of heights against the line it should be: how far off, and the biggest step past what the slope itself makes
  const line = (kind, what, got, want) => { let off = 0, step = 0; for (let i = 0; i < got.length; i++){ if (got[i] == null){ say(kind, what + ': a hole in it'); return; } off = Math.max(off, Math.abs(got[i] - want[i])); if (i) step = Math.max(step, Math.abs(got[i] - got[i - 1]) - Math.abs(want[i] - want[i - 1])); }
    if (step > EPS) say(kind, `${what}: a step of ${step.toFixed(3)} ft`); if (off > NEAR) say(kind, `${what}: ${off.toFixed(3)} ft off`); };
  const DS = 0.02;

  // 1. the carpet and the ball on it, everywhere but on a slope between floors. Within a quarter foot of a pond the physics' own grid
  // may already call it water (C.mats), and there the ball is in it
  const onRamp = (x, y) => C.ramps.some(r => { const a = (x - r.x) * r.dx + (y - r.y) * r.dy; return a < 0.3 && a > -r.len - 0.3 && Math.abs((y - r.y) * r.dx - (x - r.x) * r.dy) < r.w / 2 + 0.3; }), same = (x, y, m) => [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].every(d => C.matFn(x + d[0], y + d[1]) === m);
  let wf = 0, wb = 0, wat = ''; for (let y = C.bounds[1]; y < C.bounds[3]; y += 0.37) for (let x = C.bounds[0]; x < C.bounds[2]; x += 0.37){ const m = C.matFn(x, y); if (m === M.OUT || m === M.WATER || m === M.ICE || m === M.FLOW || C.mats.at(x, y) !== m || onRamp(x, y) || !same(x, y, m)) continue; const z = carpet(x, y); if (z == null){ wf = 9; continue; }
    wf = Math.max(wf, Math.abs(z - (CARP + F.h(x, y) * K + C.tierAt(x, y)))); const e = Math.abs(z - V.zAt(x, y)); if (e > wb){ wb = e; wat = `${x.toFixed(2)}, ${y.toFixed(2)}`; } }
  if (wf > 0.03) say('carpet', `the carpet is ${wf.toFixed(3)} ft from the physics' field`); if (wb > 0.03) say('ball', `the ball is ${wb.toFixed(3)} ft from the carpet at ${wat}`);

  // 2. a ramp lane: up its middle and both its sides, a little into each room. The physics' own ridge says where it rises
  C.climbs.forEach((c, ci) => { const xm = (c.x0 + c.x1) / 2, ya = c.y1 + 0.5, yb = c.y0 - 0.5, rg = C.comps.find(q => q.k === 'ridge' && Math.abs(q.x - xm) < 0.01 && q.y > c.y0 && q.y < c.y1), ph = y => { let u = rg ? Math.min(1, Math.max(0, ((y - rg.y) * rg.ny + rg.w) / (2 * rg.w))) : 0; return u * u * (3 - 2 * u); },
    lo = carpet(xm, ya) - F.h(xm, ya) * K, rise = carpet(xm, yb) - F.h(xm, yb) * K - lo, want1 = (x, y) => lo + F.h(x, y) * K + rise * ph(y); out.lanes++;
    if (!rg){ say('data', `ramp lane ${ci + 1}: drawn ${rise.toFixed(2)} ft up, and the physics has no slope there`); return; }
    if (rise * rg.a < 0) say('data', `ramp lane ${ci + 1}: drawn ${rise.toFixed(2)} ft up, and the physics runs the other way`);
    for (const x of [xm, c.x0 + 0.2, c.x1 - 0.2]){ const got = [], ball = [], want = []; for (let y = ya; y >= yb; y -= DS){ got.push(carpet(x, y)); ball.push(V.zAt(x, y)); want.push(want1(x, y)); } line('lane', `ramp lane ${ci + 1}`, got, want); line('ball', `the ball on ramp lane ${ci + 1}`, ball, want); }
    const T = tops(c.x0 - 1, c.y0, c.x1 + 1, c.y1); for (const x of [c.x0 - 0.35, c.x1 + 0.35]){ const got = [], want = []; for (let y = c.y1 - 0.02; y >= c.y0 + 0.02; y -= DS){ got.push(T(x, y)); want.push(want1(xm, y)); } let step = 0; for (let i = 1; i < got.length; i++) step = Math.max(step, Math.abs(got[i] - got[i - 1]) - Math.abs(want[i] - want[i - 1])); if (step > EPS * 2) say('rail', `the rail of ramp lane ${ci + 1}: a step of ${step.toFixed(3)} ft`); } });

  // 3. a river down a level: along its middle, one line from its top to its foot
  C.rivers.forEach((r, ri) => { if (Math.abs(r.z0 - r.z1) < 1e-3) return; out.rivers++; const got = [], want = [], cut = []; for (let s = 0.1; s < r.L - 0.1; s += DS){ const g = r.segs.find(q => s <= q.s0 + q.l) || r.segs[r.segs.length - 1], x = g.ax + g.tx * (s - g.s0), y = g.ay + g.ty * (s - g.s0); if (C.matFn(x, y) !== M.FLOW) continue; got.push(carpet(x, y)); want.push(CARP - 0.16 + r.z0 + (r.z1 - r.z0) * s / r.L); }
    line('river', `river ${ri + 1}`, got, want); });

  // 4. a jump's ramp: up its middle and near each side, from the floor at its foot to the height the physics throws the ball from
  C.ramps.forEach((r, ri) => { out.jumps++; const T = tops(r.x - r.w / 2 - r.len, r.y - r.w / 2 - r.len, r.x + r.w / 2 + r.len, r.y + r.w / 2 + r.len); for (const k of [0.03, -0.42, 0.42]){ const s = k * r.w, got = [], want = [], ball = []; for (let a = -r.len + 0.02; a <= -0.02; a += DS){ const x = r.x + r.dx * a - r.dy * s, y = r.y + r.dy * a + r.dx * s, fl = carpet(x, y); if (fl == null) continue; got.push(Math.max(fl, T(x, y))); ball.push(V.zAt(x, y)); want.push(fl + r.h * (1 + a / r.len)); } line('jump', `jump ${ri + 1}`, got, want); line('ball', `the ball on jump ${ri + 1}`, ball, want); } });

  // 5. a bridge, down: the deck the painter is handed (deckAt), or in an old checkout the painter itself, through a camera that answers in feet
  C.bridges.forEach((q, qi) => { out.bridges++; let t = 0; for (; t < q.period; t += q.period / 200){ const ph = ((t / q.period + q.phase) % 1 + 1) % 1; if (Math.abs(ph - q.duty / 2) < 0.02) break; }
    const one = Object.create(C); for (const k in C) if (Array.isArray(C[k]) && !/^(bounds|poly|polys|allPts|edges|rooms|comps|flats|cup|tee|zones)$/.test(k)) one[k] = []; one.bridges = [q]; const pass = pr => { const L = [], cx = new Proxy({}, { get:(o, k) => k === 'moveTo' || k === 'lineTo' ? (x, y) => L.push([x, y]) : () => ({ addColorStop(){} }), set:() => true }); const W = Object.create(V); W.pr = pr; W.base = V; P._pieces(cx, one, { v3:W, k:1, ox:0, oy:0, s:1 }, t); return L.slice(0, 4); };
    const D = P._deckAt ? P._deckAt(C, q, V, t) : null, A = D ? D.map(p => [p[0], p[1]]) : pass((x, y, z) => [x, y]), Z = D ? D.map(p => [p[2], 0]) : pass((x, y, z) => [z, 0]); let gap = 0, wet = 0; A.forEach((p, i) => { const s = Math.abs(p[1] - q.y0) < Math.abs(p[1] - q.y1) ? -1 : 1, x = Math.min(q.x1 - 0.15, Math.max(q.x0 + 0.15, p[0])); let d = 0.07, m; for (; d < 1.2; d += 0.05){ m = C.matFn(x, p[1] + s * d); if (m !== M.WATER && m !== M.OUT) break; } wet = Math.max(wet, d); const z = carpet(x, p[1] + s * d); gap = Math.max(gap, z == null ? 9 : Math.abs(z - Z[i][0])); });
    if (gap > NEAR) say('bridge', `bridge ${qi + 1}: an end is ${gap.toFixed(3)} ft from the floor it meets`); if (wet > 0.3) say('bridge', `bridge ${qi + 1}: stops ${wet.toFixed(2)} ft short of the floor`);
    let sunk = D ? -9 : -1; if (D) for (let i = 1; i < 10; i++) for (const e of [0.1, 0.5, 0.9]){ const v = i / 10, N = A.map((p, k) => [p, Z[k][0]]).filter(p => Math.abs(p[0][1] - q.y0) < 0.01), S = A.map((p, k) => [p, Z[k][0]]).filter(p => Math.abs(p[0][1] - q.y0) >= 0.01), mid = L => L.sort((a, c) => a[0][0] - c[0][0])[0][1] * (1 - e) + L[1][1] * e; if (N.length !== 2) continue; const w = carpet(q.x0 + (q.x1 - q.x0) * e, q.y0 + (q.y1 - q.y0) * v); if (w != null) sunk = Math.max(sunk, w - (mid(N) * (1 - v) + mid(S) * v)); } if (sunk > -0.05) say('bridge', `bridge ${qi + 1}: the water comes within ${(-sunk).toFixed(3)} ft of the top of its deck`);
    V.clk = t; let off = 0; for (let i = 1; i < 20; i++){ const v = i / 20, y = q.y0 + (q.y1 - q.y0) * v, x = (q.x0 + q.x1) / 2, h = z => { const n = [], s = []; A.forEach((p, k) => (Math.abs(p[1] - q.y0) < 0.01 ? n : s).push(Z[k][0])); return n.reduce((a, c) => a + c, 0) / n.length * (1 - v) + s.reduce((a, c) => a + c, 0) / s.length * v; }; off = Math.max(off, Math.abs(V.zAt(x, y) - h())); } V.clk = null; if (off > NEAR) say('ball', `the ball on bridge ${qi + 1} is ${off.toFixed(3)} ft from its deck`); });
  return out; }; });

const all = []; let t0 = Date.now(); for (const [t, n] of jobs){ let r; try { r = await pg.evaluate(([t, n]) => slopeHole(t, n), [t, n]); } catch (e){ r = { name:'?', lanes:0, rivers:0, jumps:0, bridges:0, bad:[['throw', e.message.split('\n')[0]]] }; } r.id = t + ':' + n; all.push(r); }
const of = k => all.filter(r => r[k]), wrong = (rs, ...ks) => rs.filter(r => r.bad.some(b => ks.includes(b[0]))), show = (rs, ks) => rs.length ? ': ' + rs.slice(0, 6).map(r => `${r.id} ${r.name} (${r.bad.filter(b => ks.includes(b[0])).map(b => b[1])[0]})`).join('; ') + (rs.length > 6 ? ` and ${rs.length - 6} more` : '') : '';
const sloped = all.filter(r => r.lanes || r.rivers || r.jumps);
console.log(`\n${all.length} holes in ${Math.round((Date.now() - t0) / 1000)}s. ${sloped.length} with a slope between heights (${of('lanes').length} with a ramp lane, ${of('rivers').length} with a river down a level, ${of('jumps').length} with a jump's ramp), ${of('bridges').length} with a bridge\n`);
for (const [ks, rs, t] of [[['carpet'], all, 'the carpet is drawn at the height of the physics\' field'], [['lane', 'rail'], of('lanes'), 'every ramp lane is one smooth slope from floor to floor, and its rails run with it'], [['data'], of('lanes'), 'and each rises the way the physics\' ridge does'], [['river'], of('rivers'), 'every river down a level is one line'], [['jump'], of('jumps'), 'every jump\'s ramp is one plane from the carpet to the lip the ball leaves'], [['bridge'], of('bridges'), 'every bridge rests on the floor at both ends'], [['ball'], all, 'the ball is drawn on what is drawn under it'], [['throw'], all, 'every hole builds']]){ const w = wrong(rs, ...ks); claim(!w.length, `${t} (${rs.length - w.length} of ${rs.length} holes)` + show(w, ks)); }
const any = all.filter(r => r.bad.some(b => b[0] !== 'data')); console.log(`\n${any.length} holes wrong in all: ${wrong(sloped, 'lane', 'rail', 'river', 'jump').length} of the ${sloped.length} with a slope, ${wrong(of('bridges'), 'bridge').length} of the ${of('bridges').length} with a bridge`);
if (process.argv.includes('--json')) console.log(JSON.stringify(all.filter(r => r.bad.length)));
claim(!errs.length, 'nothing thrown' + (errs.length ? ': ' + errs[0] : ''));
await b.close(); srv.close(); console.log(bad ? `\n${bad} failed` : '\nall passed'); process.exit(bad ? 1 : 0);
