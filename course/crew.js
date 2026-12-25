/* Run The Course: the staff at work, for the renderer.
 *
 * THE OWNER, 2026-12-23: "The staff need to visually be running the course as well and doing their jobs". Every hire is a
 * person with somewhere to be. What they are doing comes from the sim (crewWork in sim.js, and the groups themselves);
 * how they get there and what they hold is drawn here.
 *
 *   const CREW = createCrew(kit)     kit: the renderer's own tools, by name
 *   CREW.people(S, ctx, alpha, time) move everyone and set their figures down (render.js draw, with the other people)
 *   CREW.props()                     what is in their hands, laid with the bits (render.js bitsDraw)
 *   CREW.shine(ord, v)               a green's condition as shown: it comes up as the mower crosses it
 *   CREW.state()                     where each one is drawn, for the browser check
 *   CREW.guests                      the golfers using what the player built (guests.js), drawn with the same walk and the same hands
 *
 * IT ONLY READS. Nothing here is the sim's, and the sim never waits for a figure to arrive. Everyone moves on the sim's own
 * clock (ticks, not frames), so at eight or twelve times the speed they cover the ground they should and are never left
 * behind; the steps of a walk stay on the eye's clock, so nobody's legs blur. When the day is paused they stand still.
 *
 * TRUE, from the sim: who is at a station and how far through the job they are, the green being cut or mended and what it will
 * be, a check in and how many paid, a group sent off, keys handed over and how many carts, food and drinks sold, the baskets
 * left, the caddies that are out. FOR THE EYE ONLY: the way they walk, what they do between jobs (a counter wiped, a
 * cart cleaned, a bunker raked, balls picked, a rack put straight, a teacher's own practice), when in the day a pupil has the lesson the sim gave them, and the General Manager's rounds.
 *
 * COST: two instanced meshes (the machines, as plain boxes, and the mown stripes). The people are the sheets already up, and
 * what they hold is in the bits' one draw call.
 *
 * THE HANDS (2026-12-24) are baked poses, not props alone: a.arm is 'give' (an arm out, again and again), 'out' (held out), 'carry' (two hands in
 * front) or 'wave', and what they hold goes where the hand is in that picture (HANDS). THE SECOND BEVERAGE CART is drawing only: with
 * all eighteen open the one driver hired has a mate with a cart of their own. It is in no count: state() lists it apart, as `bevs`. */

import { createGuests } from './guests.js?v=3';   // the golfers, using what stands

export const HANDS = {
  ro: [[20, 29], [20, 25], [16, 23], [20, 27], [-20, 24], [-20, 27], [-16, 23], [-20, 25]], rh: [[16, 22], [15, 19], [11, 18], [15, 22], [-16, 19], [-15, 22], [-11, 18], [-15, 19]], co: [[0, 22], [7, 21], [10, 18], [7, 15], [0, 14], [-7, 15], [-10, 18], [-7, 21]],
  v0: [[16, 42], [16, 39], [11, 37], [16, 41], [-16, 38], [-16, 41], [-11, 37], [-16, 39]], v1: [[19, 40], [19, 36], [15, 34], [19, 38], [-19, 35], [-19, 38], [-15, 34], [-19, 36]], v2: [[22, 37], [21, 34], [17, 31], [21, 35], [-22, 32], [-21, 35], [-17, 31], [-21, 34]] };

export function createCrew(K) {
  const { THREE, scene, map, cfg, hAt, figure, lookA, UNIFORM, gcart, lay, spawn, shadow, inView, hash, clip, ROOM, SCREEN, C, CELL } = K;
  const { UPX, UPY, RTX, RTY, CE, SE } = SCREEN, TICK = cfg.shift.tick, PXW = 0.043;
  const ACT = new Map(), CADS = new Map();
  let day = '', T = -1, ds = 0, rt = 0, rd = 0, S = null, ctx = null, seenDay = false;

  /* ---- the machines: boxes, one draw call for all of them ---- */
  const BOX = 300, box = K.instanced(new THREE.BoxGeometry(1, 1, 1), K.lam({}), BOX, scene), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const STR = 120, stripes = K.instanced(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), STR, scene);
  stripes.renderOrder = 1; stripes.userData.flat = box.userData.flat = true;   // a soft shadow is laid under each machine: a second pass of its boxes would cost as much again
  let nBox = 0, nStr = 0, E = 0; const COL = new Map(), hue = h => { let c = COL.get(h); if (!c) COL.set(h, c = new THREE.Color(h)); return c; };
  /* a machine's boxes: across, along (its nose is +), up from the ground, then wide, long, tall, and the colour. 'club' is the club's own */
  const WHEELS = (w, f, b, r) => [[-w, f, 0, 0.26, r, r], [w, f, 0, 0.26, r, r], [-w, b, 0, 0.26, r, r], [w, b, 0, 0.26, r, r]].map(q => q.concat(C.dark));
  const MODEL = {
    mower: WHEELS(0.62, 0.62, -0.72, 0.52).concat([[0, 0.98, 0.1, 1.9, 0.6, 0.24, C.dark], [0, 0.98, 0.34, 1.7, 0.42, 0.08, 0xf2c230], [0, -0.05, 0.36, 1.0, 1.9, 0.3, 0x2f8a5a], [0, 0.6, 0.66, 0.84, 0.66, 0.34, 0x2f8a5a], [0, 0.6, 1.0, 0.5, 0.5, 0.05, 0xf2c230], [0, -0.62, 0.66, 0.74, 0.2, 0.56, C.dark], [0, -1.12, 0.42, 1.1, 0.5, 0.62, 0xe8dcc0]]),
    picker: WHEELS(0.62, 0.5, -0.72, 0.5).concat([[0, 1.35, 0.1, 3.0, 0.42, 0.5, 0xf4f1e6], [0, 1.35, 0.62, 3.0, 0.5, 0.06, 0xe5483b], [0, 0.0, 0.34, 1.0, 1.9, 0.32, 0xe5483b], [0, 0.55, 0.66, 0.84, 0.6, 0.3, 0xe5483b], [0, -0.62, 0.66, 0.74, 0.2, 0.56, C.dark], [0, -1.15, 0.4, 1.2, 0.6, 0.6, 0xf4f1e6]]),
    /* what makes a guest's cart the beverage cart: a cooler over the bag well with its lid up, bottles, and a board on the side */
    bev: [[0, -1.02, 0.66, 1.42, 0.74, 0.78, 0x2f6fd0], [0, -1.02, 1.44, 1.5, 0.82, 0.1, 0xfffdf6], [0, -1.41, 0.86, 1.0, 0.06, 0.4, 0xfffdf6], [-0.4, -1.02, 1.54, 0.16, 0.16, 0.3, 0xe5483b], [0, -1.02, 1.54, 0.16, 0.16, 0.36, 0x35c26b], [0.4, -1.02, 1.54, 0.16, 0.16, 0.3, 0xf2c230], [-0.74, -0.35, 0.72, 0.05, 0.9, 0.34, 0x2f6fd0], [0.74, -0.35, 0.72, 0.05, 0.9, 0.34, 0x2f6fd0]],
    /* the cook's grill, at the end of the counter: a drum on legs, coals under a grate, and a shelf */
    grill: [[-0.36, 0, 0, 0.1, 0.1, 0.62, C.dark], [0.36, 0, 0, 0.1, 0.1, 0.62, C.dark], [0, 0, 0.6, 1.0, 0.66, 0.34, 0xc23a2e], [0, 0, 0.94, 0.86, 0.52, 0.05, C.dark], [-0.16, 0.05, 0.98, 0.18, 0.18, 0.07, 0x7a4a26], [0.18, -0.06, 0.98, 0.18, 0.18, 0.07, 0x7a4a26], [0.74, 0, 0.8, 0.42, 0.5, 0.07, 0xe8d8b0]],
    /* a guest's car on the move (a parked one is a picture): -1 is its own colour */
    car: WHEELS(0.76, 0.95, -0.95, 0.56).concat([[0, 0, 0.26, 1.66, 3.1, 0.56, -1], [0, -0.16, 0.82, 1.42, 1.62, 0.5, 0x34424c], [0, -0.16, 1.3, 1.36, 1.3, 0.08, -1], [0, 1.54, 0.5, 1.3, 0.06, 0.18, 0xfff3c4], [0, -1.54, 0.5, 1.3, 0.06, 0.18, 0xe5483b]]),
    /* THE PRO SHOP'S RACKS, out in front while somebody runs it: a table of folded shirts, a rail of them, and (a shop built up) a stand of caps and bags */
    table: [[-0.7, 0, 0, 0.1, 0.5, 0.6, 0x8a5a34], [0.7, 0, 0, 0.1, 0.5, 0.6, 0x8a5a34], [0, 0, 0.6, 1.7, 0.66, 0.08, 0xd9b36a], ...[0x3d7fd9, 0xf4f1e6, 0xe5483b, 0x35c26b].map((c, i) => [-0.6 + i * 0.4, 0, 0.68, 0.32, 0.46, i % 2 ? 0.14 : 0.22, c])],
    rail: [[-0.8, 0, 0, 0.08, 0.5, 0.08, C.dark], [0.8, 0, 0, 0.08, 0.5, 0.08, C.dark], [-0.8, 0, 0, 0.07, 0.07, 1.16, C.dark], [0.8, 0, 0, 0.07, 0.07, 1.16, C.dark], [0, 0, 1.12, 1.66, 0.07, 0.07, C.dark], ...[0xe5483b, 0xf4f1e6, 0x2f6fd0, 0xf2c230, 0x2fa89a, 0xf4f1e6].map((c, i) => [-0.62 + i * 0.25, 0, 0.46, 0.17, 0.46, 0.64, c])],
    stand: [[0, 0, 0, 1.5, 0.6, 0.5, 0x8a5a34], [0, 0.16, 0.5, 1.5, 0.28, 0.32, 0x8a5a34], ...[0xe5483b, 0xf4f1e6, 0x2f6fd0].map((c, i) => [-0.48 + i * 0.48, -0.14, 0.5, 0.28, 0.26, 0.14, c]), ...[0x35c26b, 0xf2c230, 0xe5483b].map((c, i) => [-0.48 + i * 0.48, 0.16, 0.82, 0.28, 0.26, 0.14, c])],
    basket: [[0, 0, 0, 0.52, 0.52, 0.42, C.accentDark], [0, 0, 0.42, 0.44, 0.44, 0.1, 0xffffff]]
  };
  function solid(name, x, y, dx, dy, lift, own) {
    const L = MODEL[name], g = hAt(x, y) + (lift || 0); Q.setFromAxisAngle(UP, Math.atan2(-dx, dy));
    for (const b of L) { if (nBox >= BOX) return; P.set(x + dy * b[0] + dx * b[1], g + b[2] + b[5] / 2, -(y - dx * b[0] + dy * b[1])); Z.set(b[3], b[5], b[4]); box.setMatrixAt(nBox, M.compose(P, Q, Z)); box.setColorAt(nBox++, hue(b[6] < 0 ? own : b[6])); }
  }
  function stripe(x, y, dx, dy, len, w, c) { if (nStr >= STR || len < 0.05) return; Q.setFromAxisAngle(UP, Math.atan2(-dx, dy)); P.set(x, hAt(x, y) + 0.09, -y); Z.set(w, 1, len); stripes.setMatrixAt(nStr, M.compose(P, Q, Z)); stripes.setColorAt(nStr++, hue(c)); }

  /* ---- what they hold: laid on the person's own pixels (dx right and dy up from between the feet), in front of them or behind ---- */
  const HELD = 260, held = new Float32Array(HELD * 7); let nHeld = 0;
  const unit = () => K.unit() || PXW;
  function put(a, cell, dx, dy, s, hex, back) {
    if (nHeld >= HELD || !a.near) return; const u = unit(), o = nHeld++ * 7, up = dy * u / CE;
    held[o] = cell; held[o + 1] = a.x + RTX * dx * u; held[o + 2] = a.y + RTY * dx * u; held[o + 3] = hAt(a.x, a.y) + (a.lift || 0) + up; held[o + 4] = s; held[o + 5] = (back ? 0.9 : 1.5) - up * SE; held[o + 6] = hex === undefined ? 0xffffff : hex; }
  const dot = (a, dx, dy, px, hex, back) => put(a, CELL.dot, dx, dy, px / 16, hex, back);
  function rod(a, x0, y0, x1, y1, hex, back, w) { const l = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(l / 1.6)); for (let i = 0; i <= n; i++) dot(a, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w || 2, hex, back); }
  function props() { for (let i = 0; i < nHeld; i++) { const o = i * 7, h = held[o + 6]; lay(held[o], held[o + 1], held[o + 2], held[o + 3], held[o + 4], 1, held[o + 5], (h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255, false); } }
  /* something small that changes hands: a card, a key, a cup. It goes over in an arc, on the eye's clock */
  function toss(cell, ax, ay, ah, bx, by, bh, sec, wait, hex) { if (!inView(ax, ay, 2)) return; const g0 = hAt(ax, ay) + ah, g1 = hAt(bx, by) + bh, fall = 7; spawn(cell, ax, ay, g0, (bx - ax) / sec, (by - ay) / sec, (g1 - g0) / sec + fall * sec / 2, fall, 0, 1, 1, sec * 1.15, 1, 4, hex === undefined ? 0xffffff : hex, wait || 0); }

  /* ---- the way there: over a grid of the land, along the paths where there are any, round every building, the water, the trees and the golf ---- */
  const G = 1.5, B0 = map.bounds, gw = Math.ceil((B0.x1 - B0.x0) / G) + 2, gh = Math.ceil((B0.y1 - B0.y0) / G) + 2, cost = new Float32Array(gw * gh), gs = new Float32Array(gw * gh), from = new Int32Array(gw * gh), mark = new Int32Array(gw * gh), heap = new Int32Array(gw * gh * 2), hk = new Float32Array(gw * gh * 2);
  let gridUp = false, gen = 0;
  const gx = x => Math.max(0, Math.min(gw - 1, Math.round((x - B0.x0) / G))), gy = y => Math.max(0, Math.min(gh - 1, Math.round((y - B0.y0) / G))), wx = i => B0.x0 + (i % gw) * G, wy = i => B0.y0 + Math.floor(i / gw) * G;
  function stamp(x, y, r, v, how) { for (let j = gy(y - r); j <= gy(y + r); j++) for (let i = gx(x - r); i <= gx(x + r); i++) { const X = B0.x0 + i * G - x, Y = B0.y0 + j * G - y; if (X * X + Y * Y > r * r) continue; const q = j * gw + i; cost[q] = how === 'max' ? Math.max(cost[q], v) : v; } }
  const line = (a, b, r, v, how) => { const l = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(l / 1.2)); for (let i = 0; i <= n; i++) stamp(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, r, v, how); };
  function grid() {
    gridUp = true; cost.fill(2.4);
    for (const [a, b] of K.legs()) line(a, b, 1.2, 1);
    for (const f of ROOM.flat) if (f.x1 - f.x0 < 60) for (let y = f.y0; y <= f.y1; y += G) for (let x = f.x0; x <= f.x1; x += G) cost[gy(y) * gw + gx(x)] = f.x0 === RG.x - RG.w / 2 ? 9 : 1;   // paved, but for the range: nobody walks out among the balls
    if (S.pads.putting_green && S.pads.putting_green.st === 'done') stamp(map.puttingGreen.x, map.puttingGreen.y, map.puttingGreen.r + 0.6, 9, 'max');
    { const p = map.parking, a = p.w / 2 + 2, b = p.d / 2 + 1; line({ x: p.x - a, y: p.y - b }, { x: p.x + a, y: p.y - b }, 1.2, 12, 'max'); for (const s of [-a, a]) line({ x: p.x + s, y: p.y - b }, { x: p.x + s, y: p.y + b }, 1.2, 12, 'max'); }   // the lot has a hedge and fences round it
    const d = map.draw, sand = [];
    for (const ord of S.open) { const h = ctx.route.holes[ord]; for (let i = 1; i < h.line.length; i++) line(h.line[i - 1], h.line[i], d.fairwayHalf + 0.6, 5, 'max'); stamp(h.green.x, h.green.y, d.greenR + 1, 6, 'max'); stamp(h.tee.x, h.tee.y, 2, 6, 'max'); }
    for (const h of S.holes || []) for (const z of (h.hazards || []).concat(K.traps(h.line, map))) if (z.type === 'bunker') { stamp(z.x, z.y, z.r + 0.5, 9, 'max'); if (S.play.includes(h.ord)) sand.push({ x: z.x, y: z.y, r: z.r, ord: h.ord, t: -1e9 }); }
    SAND = sand;
    for (const w of K.wants()) if (w.kind) stamp(w.x, w.y, 1, 14, 'max');
    /* and what nobody goes through: the water, the sea, and every building at its biggest */
    const shut = (x, y, r) => stamp(x, y, r, 0);
    for (const h of S.holes || []) for (const z of h.hazards || []) if (z.type === 'water') shut(z.x, z.y, (z.r || 2) + 0.9);
    const po = map.pond === undefined ? { x: 22.5, y: 49.5, r: 5.5 } : map.pond; if (po) shut(po.x, po.y, po.r + 1.2);
    if (K.shore) for (let i = 0; i < cost.length; i++) if (K.shore(wx(i), wy(i)) < 3) cost[i] = 0;
    for (const b of ROOM.box) { if (b.h < 2 || (map.gate.x > b.x0 - 0.1 && map.gate.x < b.x1 + 0.1 && map.gate.y > b.y0 - 1 && map.gate.y < b.y1 + 1)) continue;
      for (let y = b.y0 - 0.5; y <= b.y1 + 0.5 + G; y += G) for (let x = b.x0 - 0.5; x <= b.x1 + 0.5 + G; x += G) { const X = Math.min(x, b.x1 + 0.5), Y = Math.min(y, b.y1 + 0.5); cost[gy(Y) * gw + gx(X)] = 0; } }
  }
  let SAND = [];
  const shutAt = (x, y) => cost[gy(y) * gw + gx(x)] === 0;
  function clear(x0, y0, x1, y1) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.6); for (let i = 0; i <= n; i++) if (shutAt(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false; return true; }
  function open(x, y) { const i = gx(x), j = gy(y); if (cost[j * gw + i] > 0) return j * gw + i; let best = -1, bd = 1e9; for (let r = 1; r < 9 && best < 0; r++) for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { if (Math.max(Math.abs(u), Math.abs(v)) !== r) continue; const X = i + u, Y = j + v; if (X < 0 || Y < 0 || X >= gw || Y >= gh || !(cost[Y * gw + X] > 0)) continue; const d = Math.hypot(B0.x0 + X * G - x, B0.y0 + Y * G - y); if (d < bd) { bd = d; best = Y * gw + X; } } return best; }
  let hn = 0;
  function push(i, k) { let c = hn++; while (c > 0) { const p = (c - 1) >> 1; if (hk[p] <= k) break; hk[c] = hk[p]; heap[c] = heap[p]; c = p; } hk[c] = k; heap[c] = i; }
  function pop() { const top = heap[0], k = hk[--hn], i = heap[hn]; let c = 0; for (;;) { let n = c * 2 + 1; if (n >= hn) break; if (n + 1 < hn && hk[n + 1] < hk[n]) n++; if (hk[n] >= k) break; hk[c] = hk[n]; heap[c] = heap[n]; c = n; } hk[c] = k; heap[c] = i; return top; }
  const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  function way(x0, y0, x1, y1) {
    if (!gridUp) grid();
    const far = Math.hypot(x1 - x0, y1 - y0); if (far < 5 && clear(x0, y0, x1, y1)) return [{ x: x1, y: y1 }];
    const a = open(x0, y0), b = open(x1, y1); if (a < 0 || b < 0 || a === b) return [{ x: x1, y: y1 }];
    const bi = b % gw, bj = Math.floor(b / gw), guess = i => { const u = Math.abs(i % gw - bi), v = Math.abs(Math.floor(i / gw) - bj); return Math.max(u, v) + 0.414 * Math.min(u, v); };
    gen += 2; hn = 0; gs[a] = 0; from[a] = -1; mark[a] = gen; push(a, guess(a)); let found = false;
    while (hn) { const i = pop(); if (mark[i] === gen + 1) continue; mark[i] = gen + 1; if (i === b) { found = true; break; } const ci = i % gw, cj = Math.floor(i / gw);
      for (const [u, v, l] of NB) { const X = ci + u, Y = cj + v; if (X < 0 || Y < 0 || X >= gw || Y >= gh) continue; const n = Y * gw + X, c = cost[n]; if (!(c > 0) || mark[n] === gen + 1) continue; if (u && v && (!(cost[cj * gw + X] > 0) || !(cost[Y * gw + ci] > 0))) continue;
        const g = gs[i] + l * (c + cost[i]) / 2; if (mark[n] === gen && gs[n] <= g) continue; if (hn >= heap.length - 1) break; mark[n] = gen; gs[n] = g; from[n] = i; push(n, g + guess(n)); } }
    if (!found) return [{ x: x1, y: y1 }];
    let pts = []; for (let i = b; i >= 0; i = from[i]) pts.push({ x: wx(i), y: wy(i) }); pts.reverse();
    /* the straight runs in one piece, then the corners rounded off */
    pts = pts.filter((q, i) => i === 0 || i === pts.length - 1 || (pts[i + 1].x - q.x) * (q.y - pts[i - 1].y) !== (pts[i + 1].y - q.y) * (q.x - pts[i - 1].x));
    if (!shutAt(x0, y0)) pts[0] = { x: x0, y: y0 }; else pts.unshift({ x: x0, y: y0 });
    if (!shutAt(x1, y1) && pts.length > 1) pts[pts.length - 1] = { x: x1, y: y1 }; else pts.push({ x: x1, y: y1 });
    for (let r = 0; r < 2 && pts.length > 2; r++) { const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], l = Math.hypot(q.x - p.x, q.y - p.y), c = Math.min(0.25, 1.6 / (l || 1)); if (i > 0) o.push({ x: p.x + (q.x - p.x) * c, y: p.y + (q.y - p.y) * c }); if (i < pts.length - 2) o.push({ x: q.x - (q.x - p.x) * c, y: q.y - (q.y - p.y) * c }); } o.push(pts[pts.length - 1]); pts = o; }
    pts.shift(); return pts;
  }

  /* ---- a person, and how they move ---- */
  function actor(id, seed, x, y) { return { id, seed, on: true, x, y, yaw: 0.35, want: 0.35, path: [], pi: 0, tx: NaN, ty: NaN, len: 0, moving: false, near: false, lift: 0, st: '', t0: 0, k0: 0, v: null, n: 0, pose: '', arm: '', pt: null, col: -1, dance: 0, wait: 0, busy: false, face: null, pop: -9 }; }
  const age = a => T - a.t0, to = (a, st) => { a.st = st; a.t0 = T; a.n++; };
  function go(a, x, y) { if (Math.abs(a.tx - x) + Math.abs(a.ty - y) > 0.35 || a.tx !== a.tx) { a.tx = x; a.ty = y; a.path = way(a.x, a.y, x, y); a.pi = 0; } let l = 0, px = a.x, py = a.y; for (let i = a.pi; i < a.path.length; i++) { const q = a.path[i]; l += Math.hypot(q.x - px, q.y - py); px = q.x; py = q.y; } return a.len = l; }
  function halt(a) { a.path = []; a.pi = 0; a.tx = a.ty = NaN; a.len = 0; }
  const look = (a, x, y) => { if (Math.hypot(x - a.x, y - a.y) > 0.05) a.want = Math.atan2(x - a.x, -(y - a.y)); };
  /* one frame's walk or drive at v units a second. True once they are there */
  function move(a, v) {
    let left = v * ds; const x0 = a.x, y0 = a.y;
    while (left > 0 && a.pi < a.path.length) { const q = a.path[a.pi], dx = q.x - a.x, dy = q.y - a.y, d = Math.hypot(dx, dy); if (d <= left) { a.x = q.x; a.y = q.y; left -= d; a.pi++; } else { a.x += dx / d * left; a.y += dy / d * left; left = 0; } }
    const dx = a.x - x0, dy = a.y - y0, d = Math.hypot(dx, dy); if (d > 1e-4) { a.moving = true; a.want = Math.atan2(dx, -dy); if (a.v) steer(a.v, a.x, a.y, dx / d, dy / d, d); }
    return a.pi >= a.path.length;
  }
  function steer(v, x, y, dx, dy, d) { const k = Math.min(1, d * 0.9), hx = v.dx + (dx - v.dx) * k, hy = v.dy + (dy - v.dy) * k, l = Math.hypot(hx, hy); if (l > 0.05) { v.dx = hx / l; v.dy = hy / l; } else { v.dx = dx; v.dy = dy; } v.x = x; v.y = y; v.run = true; }
  /* fast enough to be there with `share` of the time left still in hand, never slower than a good pace nor faster than `top` */
  const pace = (len, left, base, top, share) => Math.max(base, Math.min(top, len / Math.max(0.15, left * (share || 0.6))));
  const machine = (kind, x, y, dx, dy) => ({ kind, x, y, dx, dy, run: false, n: 1 });
  const group = id => S.groups[id - 1];

  /* ---- setting one down ---- */
  const row = yaw => { const hx = Math.sin(yaw), hy = -Math.cos(yaw); return ((Math.round(Math.atan2(hx * RTX + hy * RTY, hx * UPX + hy * UPY) / (Math.PI / 4)) % 8) + 8) % 8; };
  /* the way to face so that a swing's picture is the r'th of the eight (a swing is drawn side on: a quarter turn from the ball) */
  const swingYaw = r => { const t = r * Math.PI / 4 + Math.PI / 2, x = UPX * Math.cos(t) + RTX * Math.sin(t), y = UPY * Math.cos(t) + RTY * Math.sin(t); return Math.atan2(x, -y); };
  const rowTo = (a, x, y) => { const hx = x - a.x, hy = y - a.y; return ((Math.round(Math.atan2(hx * RTX + hy * RTY, hx * UPX + hy * UPY) / (Math.PI / 4)) % 8) + 8) % 8; };
  /* where the hands and the head of the club are in those pictures, a pair for each of the eight ways (course/art/people, column 9) */
  const GRIP = [[7, 15, 16, 1], [5, 14, 13, -4], [0, 13, 0, -6], [-5, 14, -13, -5], [-8, 15, -18, 1], [-7, 14, -14, 6], [0, 12, 0, 8], [5, 14, 11, 4]];
  /* where the working hand is in the baked poses, right of and up from the feet, for each of the eight ways (course/art/people/people.json, `hands`; crew.test.mjs holds the two together): HANDS, above */
  function set(a) {
    a.near = !K.mapOn() && inView(a.x, a.y, 4);
    let d = a.want - a.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; a.yaw += d * Math.min(1, rd * 14);
    if (!a.near) return;
    const A = a.look(), sit = a.v && a.v.on === a; let lift = 0, anim = a.moving ? 1 : 0, t = 0, x = a.x, y = a.y, yaw = a.yaw;
    if (!sit) lift = a.lift0 || 0;
    if (sit) { const v = a.v; anim = 3; yaw = Math.atan2(v.dx, -v.dy); if (v.kind === 'cart' || v.kind === 'bev') { lift = K.ride; x += v.dy * -0.36; y -= v.dx * -0.36; } else { lift = 0.42; x -= v.dx * 0.25; y -= v.dy * 0.25; } }
    else if (!a.moving) {
      if (a.pose === 'rake') { anim = 2; t = 0.2; yaw = swingYaw(a.r); }
      else if (a.pose === 'swing') { anim = 2; t = a.t; yaw = swingYaw(a.r); }
      else if (a.pose === 'putt') { anim = 4; t = a.t; }
      else if (a.pose === 'sit') anim = 3;
    }
    /* the hands: which picture, and where the hand is in it */
    let h = null; if (!sit && anim < 2) { if (a.arm === 'carry') { t = a.moving ? 1 : 0; anim = 6; h = HANDS.co; } else if (a.arm && !a.moving) { if (a.arm0 !== a.arm) a.armS = rt; const u = rt - a.armS; if (a.arm === 'wave') { anim = 7; t = [0, 1, 2, 1][Math.floor(u * 7) % 4]; h = HANDS['v' + t]; } else { anim = 5; t = u < 0.1 || a.arm === 'give' && u % 1 > 0.8 ? 0 : 1; h = t ? HANDS.ro : HANDS.rh; } } }
    a.arm0 = anim > 4 ? a.arm : ''; a.pt = h && h[row(yaw)];
    if (K.drawn) K.drawn(); a.lift = anim === 3 && !sit ? 0 : lift; figure(x, y, lift, yaw, anim, t, rt, A, a.seed); a.col = K.drawn ? K.drawn() : -1; a.row = anim === 2 ? a.r : row(yaw); a.anim = anim; a.t9 = t;
    if (!sit && a.hold) a.hold(a);
  }
  function drive(v) {
    if (v) v.shown = false; if (K.mapOn() || !v || !inView(v.x, v.y, 6)) return; v.shown = true;
    if (v.kind === 'cart' || v.kind === 'bev') { for (let c = 0; c < v.n; c++) gcart(v.x - v.dx * 2.9 * c, v.y - v.dy * 2.9 * c, v.dx, v.dy); shadow(v.x, v.y, 1.3); if (v.kind === 'bev') solid('bev', v.x, v.y, v.dx, v.dy, 0); }
    else { solid(v.kind, v.x, v.y, v.dx, v.dy, v.run && ds > 0 ? Math.abs(Math.sin(rt * 30)) * 0.03 : 0); shadow(v.x, v.y, 1.2); }
  }
  const mount = (a, v) => { a.v = v; v.on = a; a.x = v.x; a.y = v.y; halt(a); }, off = (a, x, y) => { const v = a.v; if (!v) return; v.on = null; v.run = false; a.v = null; halt(a); if (x !== undefined) { a.tx = NaN; go(a, x, y); } return v; };

  /* ---- what is in a hand ---- */
  const away = a => a.row === 0 || a.row === 1 || a.row === 7, side = a => (a.row === 4 || a.row === 0 ? 0 : a.row < 4 ? 1 : -1);
  /* something in the hand that is out or up: over it, wherever the picture has it. With the arm down it hangs at their side */
  const inHand = (cell, up, hex, over) => a => { const h = a.pt || [side(a) * 8, 14]; put(a, cell, h[0] + (over || 0) * Math.sign(h[0]), h[1] + (up === undefined ? 4 : up), 1, hex); };
  /* something held in both hands, in front of them */
  const both = (cell, up, out) => a => { const h = a.pt || [side(a) * 8, 15]; put(a, cell, h[0] + side(a) * (out === undefined ? 2 : out), h[1] + (up === undefined ? 3 : up), 1, undefined, away(a)); };
  const holds = (a, arm, fn) => { a.arm = arm; a.hold = fn; };
  /* a cloth goes to and fro under the hand that is out */
  const wipes = a => holds(a, 'out', q => { const h = q.pt || [side(q) * 8, 17]; put(q, CELL.cloth, h[0] + Math.round(Math.sin(rt * 8) * 3), h[1] - 2, 1); });
  const board = a => { const h = a.pt || [side(a) * 6, 15], x = h[0] - side(a) * 1, y = h[1] + 4; put(a, CELL.clip, x, y, 1, undefined, away(a)); if (!a.moving && a.write && !away(a)) dot(a, x + Math.round(Math.sin(rt * 9) * 2), y + Math.round(Math.cos(rt * 6)), 2, 0x2f6fd0); };
  function rakes(a) { const g = GRIP[a.row], l = Math.hypot(g[2] - g[0], g[3] - g[1]), nx = (g[2] - g[0]) / l, ny = (g[3] - g[1]) / l, L = 19 + Math.sin(rt * 5) * 5, back = a.row > 4 || a.row === 0, hx = g[0] + nx * L, hy = g[1] + ny * L; rod(a, g[0] - nx * 5, g[1] - ny * 5, hx, hy, 0xb98a5a, back); const w = a.row === 2 || a.row === 6 ? 5 : 3; rod(a, hx - w, hy + (w === 5 ? 0 : nx > 0 ? 2 : -2), hx + w, hy - (w === 5 ? 0 : nx > 0 ? 2 : -2), 0x3a3f47, back); }
  const pennant = a => { const h = a.pt; if (h) put(a, CELL.pennant, h[0] + Math.sign(h[0]) * 4, h[1] + 4, 1, K.club()); };

  /* ---- the posts ---- */
  const GATE = { x: map.gate.x, y: map.gate.y - 2.4 }, CT = map.counter, CH = map.clubhouse, shopY = CH.y - CH.d / 2 - 0.24, SS = map.snackShack, KY = map.keys, BARN = map.pads.cart_barn, RG = map.range;
  const HAND = { x: KY.spot.x - 0.2, y: KY.spot.y - 3.4 }, SHED = { x: map.shed.x + 3.4, y: map.shed.y - 4.4 }, BEV = { x: map.places.bev_cart.x - 0.6, y: map.places.bev_cart.y - 0.6 }, STACK = { x: map.rangeRing.x + 1.3, y: map.rangeRing.y + 1.9 };
  /* the two kitchens: the building, where the group stands, and whether that is to the east (1) or the west (-1) of it, which is the end the food is handed over at */
  const KIT = (at, stop) => { const m = Math.sign(stop.spot.x - at.x) || -1; return { at, m, spot: stop.spot, hatch: { x: at.x - m * 3.0, y: at.y - 2.8 }, grill: { x: at.x - m * 2.5, y: at.y - 4.0 }, out: { x: at.x + m * 1.7, y: at.y - 3.6 } }; };
  const SHACK = KIT(SS, map.snack), HALF = map.halfway && map.late ? KIT(map.late.halfway, map.halfway) : SHACK;
  const KITCHENS = [['cook', 'snack_shack', SHACK], ['grill', 'halfway', HALF]];
  const CADDY = { x: CH.x + 17.2, y: CH.y - 13.4 };
  const teeBy = ord => { const h = ctx.route.holes[ord], t = h.tee, q = h.line[1], l = Math.hypot(q.x - t.x, q.y - t.y) || 1, fx = (q.x - t.x) / l, fy = (q.y - t.y) / l; let sx = t.x - h.wait.x, sy = t.y - h.wait.y; const sl = Math.hypot(sx, sy) || 1; return { x: t.x + sx / sl * 2.3 + fx * 1.2, y: t.y + sy / sl * 2.3 + fy * 1.2, t, w: h.wait }; };
  const free = () => Math.max(0, S.fx.fleet - S.cartsOut);
  const watching = () => S.phase === 'open' || S.phase === 'closing';
  const WK = {}; let was = [];

  /* THE SHOP CLERK works the open side of the counter: behind it is the wall, and under the awning nobody would ever be seen from
     up here. Here the worktop is at their elbow, the awning over their shoulder, and their face is to the golfer and to you. Whoever is at the head of the line is looked at, rung
     up (a hand on the till) and handed a card as the sim checks them in, with a coin for everyone who paid.
     Nobody there: somebody coming is waved to, a cloth goes along the counter, or the shelves are put straight. */
  const CARD = 0xffd84a;   // on pale paving a white card is not seen
  const POST = { x: CT.x - 1.2, y: shopY - 1.75 }, till = () => POST;
  function clerk(a, w) {
    const p = POST, head = S.queue.length ? group(S.queue[0]) : null, first = head && (head.st === 'queue' || head.st === 'toQueue') ? head : null, front = shopY - 1.6;
    a.busy = !!(w.at && head);
    if (first) {
      go(a, p.x, p.y); if (!move(a, pace(a.len, w.at ? w.left : 3, 2.6, 6, 0.3))) return; look(a, first.x, first.y); if (w.k > 0.3 && w.k < 0.55 && w.at) { look(a, a.x + 1.4, shopY - 0.7); holds(a, 'out', q => { const h = q.pt || [9, 19]; dot(q, h[0], h[1] - 2 + Math.floor(rt * 6) % 2 * 2, 3, 0xfff1d0); put(q, CELL.slip, h[0], h[1] + 2 + Math.round((w.k - 0.3) * 10), 1); }); return; }
      if (w.at && w.k >= 0.55 || rt < a.gave) return holds(a, 'give', inHand(CELL.slip, 4, CARD));
      if (first.st === 'toQueue' && Math.hypot(first.x - a.x, first.y - a.y) < 9) a.arm = 'wave';
      return; }
    if (rt < a.gave) { a.arm = 'out'; return; }
    if (!a.st || age(a) > 6) to(a, ['wipe', 'gaze', 'stock', 'gaze'][a.n % 4]);
    if (a.st === 'wipe') { const u = age(a) / 6, x = CT.x + 1.9 - 3.4 * Math.abs(1 - 2 * u); go(a, x, front); const there = move(a, 1.8); if (Math.abs(a.y - front) < 0.2) { wipes(a); if (there) a.want = Math.PI * 0.98; } return; }
    if (a.st === 'stock') { go(a, CT.x + 1.0 - (a.n % 3) * 0.9, front); if (move(a, 1.8)) { a.want = Math.PI * 0.98; holds(a, 'give', inHand(CELL.slip)); } return; }
    go(a, p.x, p.y); if (move(a, 1.8)) look(a, CT.x + Math.sin(T * 0.7) * 9, CT.y - 5);
  }

  /* THE STARTER stands on the first tee with the board, looks the next group over, and waves them off, a flag in the raised hand, when the sim sends
     them. A course with two starting tees keeps one starter: they drive over when their own tee is quiet, and use the radio when not. */
  function starter(a, w) {
    const r = ctx.route, posts = r.starts.map(s => teeBy(r.plan[s])); holds(a, 'carry', board); a.pose = ''; a.write = false;
    const next = r.starts.map(() => null); for (const g of S.groups) { if (g.hi !== 0 || g.sent || g.st !== 'teeWait' && g.st !== 'toTee') continue; const i = Math.max(0, r.starts.indexOf(g.s)), q = next[i]; if (!q || (g.st === 'teeWait') > (q.st === 'teeWait')) next[i] = g; }
    let at = a.tee | 0; if (at >= posts.length) at = 0;
    const calls = w.at ? (w.id === 'sendoff2' ? 1 : 0) : -1;
    /* where to be: the tee whose next group is ready sooner. The other must be well ahead before it is worth the drive */
    const due = i => { const q = next[i]; return !q ? 40 : q.st === 'teeWait' ? 0 : Math.hypot(posts[i].w.x - q.x, posts[i].w.y - q.y) / 5; };
    if (posts.length > 1 && !a.v && a.flag === undefined && !(w.at && calls === at) && due(1 - at) + 3 < due(at)) at = 1 - at;
    a.tee = at; const p = posts[at], away = Math.hypot(p.x - a.x, p.y - a.y);
    a.busy = w.at;
    if (a.flag !== undefined) { a.flag -= rd * Math.max(1, ds / Math.max(0.001, rd) / 3); if (a.flag <= 0) a.flag = undefined; }
    if (away > 0.5 && a.flag === undefined) {
      const kart = a.kart || (a.kart = machine('cart', p.x, p.y, 0, 1));
      if (away > 14 && !a.v && a.kart.on !== a) { kart.x = a.x; kart.y = a.y; kart.n = 1; mount(a, kart); }
      const l = go(a, p.x, p.y), gq = next[at]; if (move(a, a.v ? pace(l, 2, 14, 22, 0.8) : pace(l, gq && gq.st === 'teeWait' ? 2 : 6, 3.4, 6)) && a.v) off(a); return; }
    if (a.v) off(a); halt(a); const g = next[at];
    if (a.flag !== undefined || (w.at && calls === at && w.k > 0.55)) { const to = a.flag !== undefined && a.face || g || p.t; look(a, to.x, to.y); holds(a, 'wave', pennant); return; }
    if (calls >= 0 && calls !== at) { holds(a, '', q => { put(q, CELL.radio, q.row < 4 ? 6 : -6, 27, 1); }); look(a, posts[calls].x, posts[calls].y); return; }
    if (g) { look(a, g.st === 'teeWait' ? p.w.x : g.x, g.st === 'teeWait' ? p.w.y : g.y); a.write = g.st === 'teeWait'; return; }
    look(a, Math.floor(T / 4) % 3 ? p.w.x : p.t.x + 4, Math.floor(T / 4) % 3 ? p.w.y : p.t.y + 9); a.write = Math.floor(T / 3) % 4 === 0;
  }

  /* THE CART ATTENDANT fetches the carts a group was given from the end of the yard, drives them round (a second one hitched on
     behind), hands over the keys, and walks back. Between groups they wipe down the front row. Carts handed in at the shop are driven home. */
  let owed = [];
  function attendant(a, w) {
    const yard = i => { const q = K.yardAt(BARN, Math.max(0, Math.min(14, i))); return { x: q[0], y: q[1] - 2.0 }; }; a.hold = null; a.pose = ''; a.busy = w.at;
    let g = null, want = 0, soon = false; for (const q of S.groups) if ((q.st === 'keys' || q.st === 'toKeys') && q.nc > 0) { if (!g || q.st === 'keys' && g.st !== 'keys') g = q; want += q.nc; if (q.st === 'keys' || Math.hypot(q.x - KY.spot.x, q.y - KY.spot.y) < 9) soon = true; }
    const c = a.cartv, line = c && c.n || 0, at = Math.hypot(a.x - HAND.x, a.y - HAND.y) < 3;
    if (!a.v && T < a.late && a.last) { look(a, a.last.x, a.last.y); a.arm = 'out'; return; }   // the key is still in the air
    /* the carts still to come go round in one line. With a group there already they stay and hand over, and fetch after */
    if (g && !a.v && a.st !== 'fetch' && a.st !== 'park') { if (at && (line || soon)) a.st = 'hand'; else to(a, 'fetch'); }
    if (!g && (a.st === 'fetch' || a.st === 'bring' || a.st === 'hand')) { if (a.v) off(a); if (c) c.n = 0; to(a, 'back'); }
    const left = g ? (g.st === 'keys' ? w.at ? w.left : 3 : 3 + Math.hypot(g.x - KY.spot.x, g.y - KY.spot.y) / 4) : 9;
    if (a.st === 'fetch') { const s = yard(free()); const l = go(a, s.x, s.y); if (move(a, pace(l, left, 4.2, 7.5, 0.4))) { const v = machine('cart', s.x, s.y, -1, 0); v.n = Math.max(1, Math.min(4, want)); a.cartv = v; mount(a, v); to(a, 'bring'); } return; }
    if (a.st === 'bring') { const l = go(a, HAND.x, HAND.y); if (move(a, pace(l, left, 7, 16, 0.6))) { off(a); a.x = HAND.x + 1.1; a.y = HAND.y + 0.9; to(a, 'hand'); } return; }
    if (a.st === 'hand') { if (g) { look(a, g.x, g.y); holds(a, g.st === 'keys' ? 'give' : Math.hypot(g.x - a.x, g.y - a.y) < 9 ? 'wave' : '', inHand(CELL.key)); } return; }
    if (a.st === 'park') { const s = yard(Math.max(0, free() - 1)); const l = go(a, s.x, s.y); if (move(a, a.v ? 8 : 4)) { if (a.v) { a.v.n = 0; off(a); } owed.shift(); a.parks = false; to(a, 'back'); } return; }
    if (owed.length && !g) { const o = owed[0]; const l = go(a, o.x + 0.8, o.y - 0.8); if (move(a, 4.4)) { const v = machine('cart', o.x, o.y, 1, 0); v.n = o.n; a.cartv = v; a.parks = true; mount(a, v); to(a, 'park'); } return; }
    /* the front row, a cart at a time */
    const nf = Math.min(15, free()), base = nf > 10 ? 10 : 0, span = Math.max(1, Math.min(5, nf - base)); if (a.st !== 'wipe' || age(a) > 9) { to(a, 'wipe'); a.slot = base + (a.n * 2 + 1) % span; }
    const s = yard(a.slot), px = nf ? s.x : BARN.x + 3.4, py = nf ? s.y + 0.35 : BARN.y + 1.6; go(a, px, py); if (!move(a, 3)) return; if (nf && age(a) > 1) { look(a, px, py + 3); a.want += Math.sin(rt * 0.8) * 0.5; wipes(a); }
  }

  /* THE COOK, at the Snack Shack and at the Halfway House alike, has a grill at the end of the counter (under the awning nobody would be seen). A group on its way is cooked for, and what it
     bought is carried along the counter on a tray and handed over at its near end as the sim serves it. Nobody coming: the grill is scraped, the counter wiped. */
  function cook(H, coming, here) { const SS = H.at, HATCH = H.hatch, GRILL = H.grill, spot = H.spot, out = H.out, m = H.m; return (a, w) => {
    const g = w.at ? group(w.g) : null, due = S.groups.some(q => q.st === coming && Math.hypot(q.x - spot.x, q.y - spot.y) < 26), line = S.groups.some(q => q.st === here);
    a.busy = w.at; if (a.stay > 0) a.stay -= ds;
    if (g && (w.k > 0.3 || w.total < 2.4) || a.stay > 0 && line) { go(a, out.x, out.y); holds(a, 'carry', both(CELL.tray)); if (move(a, pace(a.len, w.at ? w.left : 1, 3.8, 9, 0.6))) { look(a, spot.x, spot.y); if (g && w.k > 0.6 || a.stay > 0 || rt < a.gave) holds(a, 'give', inHand(CELL.food)); } return; }
    if (rt < a.gave && (a.x - SS.x) * m > 0) { look(a, spot.x, spot.y); a.arm = 'out'; return; }
    if (g || due) { go(a, HATCH.x, HATCH.y); a.st = 'grill'; if (!move(a, 4.4)) return; look(a, GRILL.x, GRILL.y); const up = Math.max(0, Math.sin(rt * 7)); holds(a, 'out', q => { const h = q.pt || [-8, 16], d = Math.sign(h[0]); rod(q, h[0], h[1], h[0] + d * 5, h[1] - 4, 0x3a3f47); put(q, CELL.food, h[0] + d * 7, h[1] - 2 + Math.round(up * 8), 1); }); if ((a.wait -= rd) <= 0) { a.wait = 0.3; if (a.near) spawn(CELL.puff, GRILL.x, GRILL.y, hAt(GRILL.x, GRILL.y) + 1.1, 0.15, 0, 1.1, 0, 0.4, 0.25, 1.1, 1.3, 0.6, 3, 0xf6f3ec); } return; }
    if (a.st !== 'wipe' && a.st !== 'gaze' && a.st !== 'scrape' || age(a) > 6) to(a, ['wipe', 'gaze', 'scrape'][a.n % 3]);
    if (a.st === 'wipe') { const u = age(a) / 6, x = SS.x - m * (1.6 - 3.0 * Math.abs(1 - 2 * u)), y = SS.y - 3.0; go(a, x, y); if (move(a, 2.2)) a.want = Math.PI * 0.98; wipes(a); return; }
    go(a, HATCH.x, HATCH.y); if (!move(a, 2.4)) return; if (a.st === 'scrape') { look(a, GRILL.x, GRILL.y); const s = Math.round(Math.sin(rt * 9) * 3); holds(a, 'out', q => { const h = q.pt || [-8, 16]; rod(q, h[0], h[1], h[0] + Math.sign(h[0]) * 5 + s, h[1] - 5, 0x3a3f47); }); } else look(a, SS.x + Math.sin(T * 0.6) * 8, SS.y - 9);
  }; }

  /* THE GREENSKEEPER drives to the green the sim is cutting and takes the mower across it in passes, and the grass comes up behind
     them. The whole of a job is the sim's count: the last pass ends as the green's number changes. With a group putting there they
     keep to the collar. Nothing to cut: a bunker is raked. */
  const DONE = {}; let lawn = null;
  function lanes(g, ord, fx, fy) { const R = map.draw.greenR * 0.86, ang = hash(ord * 7 + 3) * Math.PI, dx = Math.cos(ang), dy = Math.sin(ang), n = 5, L = []; for (let i = 0; i < n; i++) { const o = (i - 2) * R * 0.42, h = Math.sqrt(R * R - o * o) * 0.94; L.push({ x: g.x - dy * o, y: g.y + dx * o, h }); }
    if ((L[0].x - fx) ** 2 + (L[0].y - fy) ** 2 > (L[4].x - fx) ** 2 + (L[4].y - fy) ** 2) L.reverse(); const p = []; L.forEach((l, i) => { const s = i % 2 ? -1 : 1; p.push([l.x - dx * l.h * s, l.y - dy * l.h * s], [l.x + dx * l.h * s, l.y + dy * l.h * s]); });
    const at = [0]; for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { ord, L, p, at, len: at[at.length - 1], dx, dy, w: R * 0.42, k0: -1, q: 0 }; }
  function mown(l, upto) { for (let i = 0; i < l.L.length; i++) { const d = Math.max(0, Math.min(1, (upto - l.at[i * 2]) / (l.at[i * 2 + 1] - l.at[i * 2]))); if (d <= 0) break; const a = l.p[i * 2], b = l.p[i * 2 + 1], ux = (b[0] - a[0]), uy = (b[1] - a[1]), s = Math.hypot(ux, uy) * d; stripe(a[0] + ux * d / 2, a[1] + uy * d / 2, l.dx, l.dy, s, l.w * 0.98, i % 2 ? 0x9fd36a : 0xf2ffc0); } }
  function keeper(a, w) {
    const m = a.kit || (a.kit = machine('mower', a.x, a.y, 0, -1)); a.hold = null; a.pose = ''; a.busy = w.at; m.run = false;
    if (w.at) {
      const ord = w.g, g = ctx.route.holes[ord].green; if (a.v !== m) { a.sand = null; if (Math.hypot(m.x - a.x, m.y - a.y) < 0.9 || w.left < 4) mount(a, m); else { go(a, m.x, m.y); move(a, pace(a.len, w.left, 4, 9, 0.2)); return; } }
      if (!lawn || lawn.ord !== ord || lawn.k > w.k + 0.05) { lawn = lanes(g, ord, a.x, a.y); halt(a); } lawn.k = w.k;
      const pg = S.busy[ord] ? group(S.busy[ord]) : null, putt = pg && pg.st === 'play' && (S.tick - pg.t0) / (pg.t1 - pg.t0) > 0.62;
      if (lawn.k0 < 0) { const q = lawn.p[0], l = go(a, q[0], q[1]); if (!move(a, pace(l, w.left, 9, 46, 0.5))) return; lawn.k0 = Math.min(0.94, w.k); }
      const q = Math.max(0, Math.min(1, (w.k - lawn.k0) / (0.985 - lawn.k0)));
      if (putt && S.phase !== 'dawn') { if (!lawn.rim) lawn.rim = Math.atan2(a.y - g.y, a.x - g.x) - q * 7; const an = lawn.rim + q * 7, R = map.draw.greenR + 1.1; halt(a); a.path = [{ x: g.x + Math.cos(an) * R, y: g.y + Math.sin(an) * R }]; move(a, 5); return; }
      lawn.rim = 0; const D = Math.max(lawn.q, q * lawn.len); lawn.q = D; let i = 1; while (i < lawn.at.length - 1 && lawn.at[i] < D) i++; const u = (D - lawn.at[i - 1]) / (lawn.at[i] - lawn.at[i - 1] || 1), x = lawn.p[i - 1][0] + (lawn.p[i][0] - lawn.p[i - 1][0]) * u, y = lawn.p[i - 1][1] + (lawn.p[i][1] - lawn.p[i - 1][1]) * u;
      a.path = [{ x, y }]; a.pi = 0; a.tx = NaN; move(a, 60); if (a.moving && a.near && (a.wait -= rd) <= 0) { a.wait = 0.09; clip(a.x - m.dx * 1.1, a.y - m.dy * 1.1, 1, -m.dx, -m.dy); }
      return; }
    lawn = null;
    if (!watching() && S.phase !== 'dawn') return home(a, m, SHED);
    /* nothing to cut: the nearest sand that is due, off the mower and round it with the rake */
    if (!a.sand || age(a) > 26) { let best = null, bd = 1e9; for (const z of SAND) { if (S.busy[z.ord]) continue; const d = Math.hypot(z.x - a.x, z.y - a.y) + Math.max(0, 90 - (T - z.t)) * 2; if (d < bd) { bd = d; best = z; } } if (!best) { return home(a, m, SHED); } a.sand = best; to(a, 'sand'); a.done = 0; a.rim = Math.atan2(a.y - best.y, a.x - best.x); }
    const z = a.sand, R = z.r + 1.5, sx = z.x + Math.cos(a.rim) * R, sy = z.y + Math.sin(a.rim) * R;
    if (S.busy[z.ord] && a.done === 0 && !a.v) { a.sand = null; return; }
    if (a.done === 0) { if (a.v !== m) { go(a, m.x, m.y); if (move(a, 4)) mount(a, m); return; } go(a, sx, sy); if (move(a, 9)) { off(a); a.done = 0.01; a.t0 = T; z.t = T; } return; }
    a.done += ds / 11; if (a.done >= 1) { a.sand = null; to(a, ''); return; }
    const step = Math.floor(a.done * 5), an = a.rim + 0.7 + step * 1.15, X = z.x + Math.cos(an) * z.r * 0.78, Y = z.y + Math.sin(an) * z.r * 0.78; a.rakeN = step; a.path = [{ x: X, y: Y }]; a.pi = 0; a.tx = NaN; if (move(a, 2.2)) { a.pose = 'rake'; const r0 = rowTo(a, z.x, z.y); a.r = r0 === 6 || r0 === 7 || r0 === 5 ? 4 : r0 === 0 ? 1 : r0; a.hold = rakes; }
    for (let i = 0; i < step; i++) { const b = a.rim + 0.7 + i * 1.15; stripe(z.x + Math.cos(b) * z.r * 0.42, z.y + Math.sin(b) * z.r * 0.42, Math.cos(b), Math.sin(b), z.r * 0.7, 0.4, 0xb8925c); }
  }
  /* the machine goes back where it lives, and whoever was on it is on foot */
  function home(a, m, p) { a.sand = null; if (Math.hypot(m.x - p.x, m.y - p.y) < 0.6) { if (a.v) off(a, p.x + 1.4, p.y - 1.2); a.free = true; if (!a.v) move(a, 3); return; } if (a.v !== m) { go(a, m.x, m.y); if (move(a, 4)) mount(a, m); return; } go(a, p.x, p.y); if (move(a, 9)) off(a, p.x + 1.4, p.y - 1.2); }

  /* THE RANGE HAND picks the range in rows. When half the baskets have gone (the sim's rule) they set out full ones; the pile by the
     range is the number the sim has left. */
  function rangeHand(a, w) {
    const m = a.kit || (a.kit = machine('picker', RG.x + RG.w / 2 - 6, RG.y + RG.d / 2 + 2, 0, 1)), low = S.baskets * 2 <= cfg.economy.rangeBaskets + 2; a.hold = null; a.pose = ''; a.busy = w.at; m.run = false;
    const gone = S.phase === 'after' && !w.at, ring = { x: STACK.x - 1.5, y: STACK.y - 0.5 };
    if (w.at || low) {
      if (a.v) { const l = go(a, ring.x - 2.5, ring.y + 2.2); if (move(a, pace(l, w.at ? w.left : 5, 7, 20, 0.35))) off(a); return; }
      if (w.at) { /* from the bin to the pile and back, a basket each time */ const q = Math.floor(w.k * 4) % 2, p = q ? { x: ring.x + 0.4, y: ring.y } : { x: ring.x - 2.2, y: ring.y + 1.2 }; go(a, p.x, p.y); const there = move(a, pace(a.len, w.left, 3.6, 9, 0.5)); if (q || !there) holds(a, 'carry', both(CELL.basket, 1, 3)); if (there) look(a, q ? STACK.x : ring.x - 4, q ? STACK.y : ring.y + 3); return; }
      go(a, ring.x, ring.y); if (move(a, 3.4)) look(a, STACK.x, STACK.y); return; }
    if (gone || !watching() && S.phase !== 'dawn') return home(a, m, { x: ring.x - 4, y: ring.y + 3 });
    if (a.v !== m) { go(a, m.x, m.y); if (move(a, 4)) mount(a, m); return; }
    /* up and down the range, one row further out each time */
    const rows = 7, i = (a.n >> 1) % rows, up = a.n % 2, X = RG.x + RG.w / 2 - 6 - i * 4, Y = RG.y + ((i + up) % 2 ? 1 : -1) * (RG.d / 2 - 1.6); go(a, X, Y); if (move(a, 5.5)) to(a, 'pick');
    if (a.near && a.moving && (a.wait -= rd) <= 0) { a.wait = 0.16; spawn(CELL.bit, a.x + m.dx * 1.2 + (Math.random() - 0.5) * 2, a.y + m.dy * 1.2, hAt(a.x, a.y) + 0.3, -m.dx * 2, -m.dy * 2, 2.4, 9, 0, 0.6, 0.6, 0.4, 1, 3, 0xffffff); }
  }

  /* THE CART DRIVERS go where the next drinks will be sold. Who the sim serves next can be worked out (who will be held on a tee, and who will have waited longest), so the sales
     to come are laid out in order with their times, and each cart is given the run of them it can really drive in time. A course with all eighteen
     open has two carts (the hired driver and a mate, who is only drawn): one alone was at fewer than half of the sales. Between sales each keeps near the group on its own nine that will want
     drinks next. Nobody is ever moved there: a sale out of reach is made without them. They step down with the cups, one for each golfer the sim sold to. */
  const RUN = [null, null], JOB = []; let runAt = -1, each = 3;
  const waitOf = g => { const n = ctx.route.plan.length, hole = g.st === 'teeWait' || g.st === 'toNext' ? g.ord : ctx.route.plan[(g.s + g.hi + 1) % n]; return ctx.route.holes[hole] || ctx.route.holes[g.ord]; };
  function runs(w, carts) {
    if (T - runAt < 0.25 && T >= runAt && !RUN.some((r, i) => r && r.g.bev === r.hi)) { for (const r of RUN) if (r) r.left = Math.max(0, r.at - T); return; } runAt = T;
    /* the next half minute as it is likely to go: when each group gets to its next tee, and when that tee lets it go (the hole in front clears, one group at a time) */
    const ask = [], n0 = ctx.route.plan.length, min = S.fx.bevMin, free = {}; JOB.length = 0; if (w.at && w.total > 0) each = w.total;
    for (const o in S.busy) if (S.busy[o]) { const q = group(S.busy[o]); free[o] = Math.max(0, (q.t1 - S.tick) / TICK); }
    for (const g of S.groups) { const v = g.cart ? cfg.shift.golferCart : cfg.shift.golferWalk;
      if (g.st === 'teeWait') ask.push({ g, hi: g.hi, ord: g.ord, a: (S.teeQ[g.ord] || []).indexOf(g.id) * 1e-3 - 1, p: 1 });
      else if (g.st === 'toNext') { let l = 0, x = g.x, y = g.y; for (let i = g.pi; i < g.path.length; i++) { l += Math.hypot(g.path[i].x - x, g.path[i].y - y); x = g.path[i].x; y = g.path[i].y; } ask.push({ g, hi: g.hi, ord: g.ord, a: l / v, p: 0.8 }); }
      else if (g.st === 'play' && g.hi + 1 < n0) { const ord = ctx.route.plan[(g.s + g.hi + 1) % n0], e = ctx.route.holes[g.ord].green, h = ctx.route.holes[ord].wait; ask.push({ g, hi: g.hi + 1, ord, a: (g.t1 - S.tick) / TICK + Math.hypot(h.x - e.x, h.y - e.y) * 1.15 / v, p: 0.6 }); } }
    ask.sort((p, q) => p.a - q.a); for (const q of ask) { q.a = Math.max(0, q.a); q.wo = q.g.wo; q.can = q.a + Math.max(0, min - q.wo); q.off = Math.max(q.a, free[q.ord] || 0); free[q.ord] = q.off + (q.g.t1 > q.g.t0 ? (q.g.t1 - q.g.t0) / TICK : 4); }
    /* and the sim's own rule for who is served: the longest wait, one after another */
    let c = 0; const line = ask.filter(q => q.hi > 0 && q.g.bev !== q.hi && q.off > q.can); if (w.at && w.g) { const i = line.findIndex(q => q.g.id === w.g); if (i >= 0) { const q = line.splice(i, 1)[0]; q.t = c = w.left; JOB.push(q); } }
    while (JOB.length < 14 && line.length && c < 30) { let q = null, e = 1e9; for (const o of line) { if (o.can > c) e = Math.min(e, o.can); else if (o.off > c && (!q || o.wo + c - o.a > q.wo + c - q.a)) q = o; }
      if (!q) { if (e > 1e8) break; c = e; continue; } line.splice(line.indexOf(q), 1); c += each; if (q.off > c - 0.3) { q.t = c; JOB.push(q); } }
    /* sharing them out, a sale at a time: for every pair of places the two carts could have got to, the best way there. What is reached counts, soonest and surest most, then the shorter drive */
    const HERE = carts.map(a => ({ x: a.x, y: a.y, t: 0 })), spot = (m, i) => (i < 0 ? HERE[m] : JOB[i]); let best = [{ a: -1, b: -1, sum: 0, by: null }];
    for (let i = 0; i < JOB.length; i++) { const q = JOB[i], h = ctx.route.holes[q.ord].wait, next = new Map(), keep = o => { const k = o.a * 64 + o.b, was = next.get(k); if (!was || o.sum > was.sum) next.set(k, o); }; q.x = h.x; q.y = h.y;
      for (const o of best) { keep(o); for (let m = 0; m < carts.length; m++) { const p = spot(m, m ? o.b : o.a), d = Math.hypot(p.x - h.x, p.y - h.y); if (p.t + (d < 3 ? 0 : d * 1.1 / 24 + 0.2) > q.t + 0.8) continue; keep({ a: m ? o.a : i, b: m ? i : o.b, sum: o.sum + q.p / (1 + q.t * 0.02) - d * 0.0008, by: { m, i, by: o.by } }); } }
      best = [...next.values()]; }
    let win = best[0]; for (const o of best) if (o.sum > win.sum) win = o; const pick = [-1, -1]; for (let l = win.by; l; l = l.by) pick[l.m] = l.i;
    for (let m = 0; m < 2; m++) { const i = pick[m]; RUN[m] = i < 0 ? null : { g: JOB[i].g, hi: JOB[i].hi, ord: JOB[i].ord, left: JOB[i].t, at: T + JOB[i].t }; }
  }
  const DEPOT = i => (i ? { x: BEV.x - 1.4, y: BEV.y - 1.9 } : BEV);
  function driver(a, w, i) {
    const m = a.kit, base = DEPOT(i); a.pose = ''; a.busy = false; m.run = false;
    if (!watching()) { if (S.phase === 'dawn') { go(a, m.x + 1.3, m.y - 1.0); if (move(a, 3)) { look(a, m.x, m.y); if (Math.floor(T / 3) % 2) holds(a, 'give', inHand(CELL.cup)); } return; } return home(a, m, base); }
    const mate = ACT.get('mate'); if (!i) runs(w, mate && mate.on && !mate.in ? [a, mate] : [a]);
    const r = RUN[i]; let g = r && r.g, left = r ? r.left : 99;
    /* somebody was served here a moment ago: the last cup is still going over */
    if (!a.v && T < a.late && a.was) { look(a, a.was.x, a.was.y); a.arm = 'out'; return; }
    if (!g) { /* nothing they can be there for: whoever is nearest the end of a hole, on their own nine where there are two carts */
      const keep = a.aim && group(a.aim), other = RUN[1 - i] && RUN[1 - i].g; let best = null, bs = -1e9; for (const q of S.groups) if (q.st === 'play' && q !== other) { const s = (S.tick - q.t0) / (q.t1 - q.t0) * 30 - Math.hypot(q.x - a.x, q.y - a.y) * 0.1 + (q === keep ? 25 : 0) - (mate && (waitOf(q).ord > 9) !== !!i ? 60 : 0); if (s > bs) { bs = s; best = q; } } g = best; }
    a.aim = g ? g.id : 0; if (!g) { home(a, m, base); return; }
    const h = r ? ctx.route.holes[r.ord] : waitOf(g), W = map.teeWait, s = i ? -1 : 1, px = h.wait.x + W.dy * 0.95 * s, py = h.wait.y - W.dx * 0.95 * s, here = Math.hypot(px - m.x, py - m.y) < 1.2 && g.st === 'teeWait'; a.was = g; a.busy = w.at && w.g === g.id;
    if (!here) { if (a.v !== m) { go(a, m.x, m.y); if (move(a, 6)) mount(a, m); return; } const l = go(a, px, py); if (move(a, pace(l, left, 9, 24, 0.6)) && g.st !== 'teeWait') { m.run = false; } return; }
    const sx = m.x + (h.wait.x - m.x) * 0.4 - UPX * 1.5, sy = m.y + (h.wait.y - m.y) * 0.4 - UPY * 1.5;   /* on the near side of the cart, where they are seen */
    if (a.v) off(a, sx, sy); else go(a, sx, sy); holds(a, 'carry', both(CELL.tray)); if (move(a, pace(a.len, left, 3, 7, 0.5))) { look(a, h.wait.x, h.wait.y); if (a.busy && w.k > 0.35) holds(a, 'give', inHand(CELL.cup)); }
  }
  /* THE GOLFER WHO PAYS steps up to the counter: the line stands well back from it (map.queue), and a card is not handed over across a plaza. The first of
     the group at its head walks up as the check in runs and falls in with the others as they go. For the eye only: the group is where the sim has it. */
  const UP2 = new Map(), upNow = { x: 0, y: 0, go: false };
  function stepsUp(g) { const c = ACT.get('clerk'), w = WK.clerk, on = g.st === 'queue' && S.queue[0] === g.id && c && c.on && !c.moving && w && w.at; let o = UP2.get(g.id); if (!o) { if (!on) return null; if (UP2.size > 40) UP2.clear(); UP2.set(g.id, o = { x: 0, y: 0, t: T }); }
    let tx = 0, ty = 0; if (on) { const dx = g.x - c.x, dy = g.y - c.y, l = Math.hypot(dx, dy) || 1; if (l > 2 && l < 9) { tx = c.x + dx / l * 1.7 - g.x; ty = c.y + dy / l * 1.7 - g.y; } }
    const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy), v = Math.max(0, T - o.t) * (on ? Math.max(4.5, d / Math.max(0.2, w.total * 0.5 - w.k * w.total)) : 5); o.t = T; if (d <= v) { o.x = tx; o.y = ty; if (!on) { UP2.delete(g.id); return null; } } else { o.x += dx / d * v; o.y += dy / d * v; }
    upNow.x = o.x; upNow.y = o.y; upNow.go = d > v; return upNow; }
  /* a golfer being served puts a hand out for it: how many of the group, and to whom */
  const TK = { n: 0, x: 0, y: 0 };
  function takes(g) { const near = (r, n, d) => { const a = ACT.get(r); if (!a || !a.on || a.moving || a.v || Math.hypot(a.x - g.x, a.y - g.y) > d) return null; TK.n = n; TK.x = a.x; TK.y = a.y; return TK; }, on = (r, k) => { const w = WK[r]; return w && w.at && w.k > k && (!w.g || w.g === g.id); };
    if (g.st === 'queue') return S.queue[0] === g.id && on('clerk', 0.55) ? near('clerk', 1, 6) : null; if (g.st === 'keys') return on('attendant', 0.4) ? near('attendant', 1, 7) : null; if (g.st === 'snack') return on('cook', 0.6) ? near('cook', 2, 6) : null; if (g.st === 'halfway') return on('grill', 0.6) ? near('grill', 2, 6) : null;
    return g.st === 'teeWait' && on('driver', 0.35) ? near('driver', 2, 6) || near('mate', 2, 6) : null; }

  /* THE SHOPKEEPER runs the racks in front of the shop, from behind them: what a group bought (the sim's sale, guests.js) is held out across
     the rack to each of them, and a coin comes back. Nobody buying: a rack is put straight, or more is fetched from the counter. */
  const RACKY = CH.y - 7.55, KEEPY = RACKY + 0.72, RACKS = [{ kind: 'table', x: CH.x - 2.9, y: RACKY }, { kind: 'rail', x: CH.x - 0.8, y: RACKY }, { kind: 'stand', x: CH.x - 4.95, y: RACKY }];
  const racks = () => (S && NOW.shop.open ? RACKS.slice(0, (S.levels.shop || 1) >= 5 ? 3 : 2) : RACKS.slice(0, 0));
  const ware = v => inHand(v.buy === 'cap' ? CELL.newcap : CELL.shopbag, v.buy === 'cap' ? 3 : -4, K.club());
  function seller(a) {
    const q = guests.buyers(), v = q.includes(a.cust) ? a.cust : q[0]; a.busy = !!v; if (v !== a.cust) { a.cust = v; a.hand = 0; }
    if (rt < a.gave && a.last) { look(a, a.last.x, a.last.y); a.arm = 'out'; if (!v || !v.there) return; }
    if (v) { const l = go(a, v.slot.x, KEEPY); if (!move(a, pace(l, 0.6, 4, 8, 0.8))) return; look(a, v.a.x, v.a.y); a.st = '';
      if (!v.there) { if (Math.hypot(v.a.x - a.x, v.a.y - a.y) < 8) a.arm = 'wave'; return; }
      if (!a.hand) a.hand = T; holds(a, 'give', ware(v)); if (T - a.hand > 0.4) { v.got = T; a.last = { x: v.a.x, y: v.a.y }; a.gave = rt + 0.4; a.hand = 0; a.cust = null; toss(CELL.coin, v.a.x, v.a.y, 1.1, a.x, a.y, 1.1, 0.45, 0.1); } return; }
    if (!a.st || age(a) > 6) to(a, ['tidy', 'gaze', 'front', 'stock'][a.n % 4]);
    const R = racks(), r = R[a.n % (R.length || 1)] || RACKS[0], folds = () => holds(a, 'out', p => { const h = p.pt || [side(p) * 8, 17]; put(p, CELL.cloth, h[0] + Math.round(Math.sin(rt * 5) * 3), h[1] - 2, 1, 0x3d7fd9); });
    if (a.st === 'tidy') { go(a, r.x + Math.sin(T * 0.8) * 0.5, KEEPY); if (move(a, 1.8)) { look(a, a.x, RACKY); folds(); } return; }
    if (a.st === 'front') { go(a, r.x + 0.2, RACKY - 0.9); if (move(a, 2.6)) { look(a, a.x, RACKY); folds(); } return; }
    if (a.st === 'stock') { const u = age(a) > 2.4; go(a, u ? r.x : CH.x + 0.5, KEEPY); if (u) holds(a, 'carry', both(CELL.shopbag)); if (move(a, 2.6)) look(a, u ? a.x : CT.x, u ? RACKY : shopY); return; }
    go(a, r.x, KEEPY); if (move(a, 2)) look(a, CT.x - 4 + Math.sin(T * 0.7) * 6, CT.y - 6);
  }

  /* THE TEACHERS (the Swing Coach at the top of the range, the Putting Coach on the practice green) have the golfers the sim gave a lesson to, before
     their round or after it (guests.js). They stand by each pupil in turn with a board, point, and on the range show the whole class how. Nobody in the class:
     whoever is coming is waved to, and they practise themselves. A swing is timed on the eye's clock, so it is a swing however fast the day runs. */
  const teacher = role => a => {
    const swing = role === 'pro', c = guests.lesson(role), on = c.on, post = postOf(role); a.hold = null; a.pose = ''; a.busy = on.length > 0; let lead = null; const mine = a.mine || (a.mine = { id: swing ? 9001 : 9002, beat: 0, in: false, helped: true });
    if (on.length) {
      if (!on.includes(a.who) || E - a.e0 > 15.6) { a.who = on[(on.indexOf(a.who) + 1) % on.length]; a.e0 = E; a.e1 = 0; } const s = a.who.slot, q = a.who.a, u = (E - a.e0) / 5.2, k = u % 1;
      if (swing && u >= 2) { const p = { x: s.x, y: RG.y + RG.d / 2 - 0.35 }; go(a, p.x, p.y); if (move(a, 3.4)) { if (!a.e1) a.e1 = E; if (E - a.e1 > 2.1) { a.hit = false; look(a, q.x, q.y); holds(a, 'out', null); } else { a.want = Math.atan2(-1, 0); shotAt(a, (E - a.e1 - 0.3) / 1.4, 9001); } }   /* a swing, then a word about it */ lead = a; }
      else { let x = s.x + 1.45, y = s.y + 1.15; if (!swing) { const dx = s.bx - s.cx, dy = s.by - s.cy, l = Math.hypot(dx, dy) || 1; x = s.bx + dx / l * 1.25; y = s.by + dy / l * 1.25; }
        go(a, x, y); if (move(a, 3)) { look(a, q.x, q.y); if (k < 0.3) holds(a, 'out', null); else { holds(a, 'carry', board); a.write = k > 0.5; } } }
    } else if (c.due && Math.hypot(c.due.a.x - a.x, c.due.a.y - a.y) < 16) { const s = c.due.slot; go(a, s.x + (swing ? 1.45 : s.x - s.bx), s.y + (swing ? 1.15 : (s.y - s.by) * 1.5)); if (move(a, 3)) { look(a, c.due.a.x, c.due.a.y); a.arm = 'wave'; } }
    else { if (a.st !== 'own' || age(a) > 14) to(a, 'own'); const s = c.slots[a.n % (c.slots.length || 1)]; go(a, s ? s.x : post.x, s ? s.y : post.y); if (move(a, 3)) { if (!s) look(a, swing ? RG.x : map.puttingGreen.x, swing ? RG.y : map.puttingGreen.y); else if (swing) { a.want = Math.atan2(-1, 0); shotAt(a, (E % 4.6) / 1.4, 9001); } else guests.putts(mine, a, s); } }
    c.lead(lead);
  };
  /* a full swing down the range, u from 0 to 1, with the ball away at the strike. It comes down out on the range and lies there a while */
  function shotAt(a, u, n) { if (u < 0 || u >= 1) { a.hit = false; return; } a.pose = 'swing'; a.t = u; a.r = rowTo(a, a.x - 9, a.y); if (u > 0.6 && !a.hit) { a.hit = true; if (a.near) { const g0 = hAt(a.x, a.y) + 0.2, w = hash((n || 7) * 3 + Math.floor(E * 2)), vx = -10 - w * 8, vy = (hash((n || 3) + Math.floor(E * 3)) - 0.5) * 3, up = 4.6 + w, sec = up / 3.5, x = Math.max(RG.x - RG.w / 2 + 1, a.x + vx * sec), y = Math.max(RG.y - RG.d / 2 + 0.6, Math.min(RG.y + RG.d / 2 - 0.6, a.y + vy * sec));
      for (let k = 0; k < 4; k++) spawn(CELL.bit, a.x, a.y + 0.5, g0, (x - a.x) / sec, (y - a.y - 0.5) / sec, up, 7, 0, 1.05 - k * 0.2, 0.75 - k * 0.12, sec, 0.95 - k * 0.2, 4, 0xffffff, k * 0.045); spawn(CELL.puff, x, y, hAt(x, y) + 0.1, 0, 0, 0.5, 0, 1, 0.2, 0.6, 0.35, 0.6, 2, 0xdfeec0, sec); spawn(CELL.bit, x, y, hAt(x, y) + 0.12, 0, 0, 0, 0, 0, 0.6, 0.6, 9, 1, 1, 0xffffff, sec); } } if (u < 0.5) a.hit = false; }

  /* THE GENERAL MANAGER walks the property with a board, waves to the groups they meet, stopping where the line is longest and round the rest in turn. */
  const ROUND = [[CT.x + 3.8, CT.y - 4.2, CT.x, CT.y - 4], [BARN.x + 0.6, BARN.y + 0.8, BARN.x + 1, BARN.y + 5], [map.waypoints.toTee[1].x + 2.6, map.waypoints.toTee[1].y - 1.6, 0, 0], [map.gardens.x - 3.6, map.gardens.y + 2.6, map.gardens.x, map.gardens.y], [SHED.x + 1.4, SHED.y - 2.6, map.shed.x, map.shed.y], [CT.x - 7.6, CT.y - 3.6, CT.x, CT.y - 4], [SS.x - 4.6, SS.y - 3.2, SS.x, SS.y - 2]];
  function manager(a) {
    holds(a, 'carry', board); a.pose = ''; a.write = false; a.busy = watching();
    /* a group passes close by: they stop and give it a wave, once */
    if (!a.met) a.met = new Set(); if (!(rt < a.wave)) { a.to = null; if (a.busy && !(rt < a.rest)) for (const g of S.groups) if (!a.met.has(g.id) && (g.st === 'toQueue' || g.st === 'queue' || g.st === 'toKeys' || g.st === 'toTee' || g.st === 'teeWait' && g.hi === 0 || g.st === 'leave') && Math.hypot(g.x - a.x, g.y - a.y) < 7) { a.met.add(g.id); a.to = g; a.wave = rt + 1.7; a.rest = rt + 6; break; } }
    if (a.to) { look(a, a.to.x, a.to.y); holds(a, 'wave', null); return; }
    if (!a.st || a.st === 'look' && age(a) > 6) { const line = S.queue.length > 1 ? 0 : S.groups.filter(g => g.st === 'teeWait' && g.hi === 0).length > 1 ? 2 : -1; a.stop = line >= 0 && line !== a.stop && a.n % 3 === 0 ? line : ((a.stop === undefined ? -1 : a.stop) + 1) % ROUND.length; to(a, 'walk'); }
    const r = ROUND[a.stop]; go(a, r[0], r[1]); if (!move(a, 2.7)) return; if (a.st === 'walk') to(a, 'look'); const h = ctx.route.holes[ctx.route.plan[0]]; look(a, r[2] || h.tee.x, r[3] || h.tee.y); a.write = age(a) > 2 && age(a) < 5;
  }

  /* A CADDIE goes out with the group they carry for (the sim's g.cad), stands by the next to play, and walks back to the shack after. */
  function caddie(a, g) {
    a.hold = bag; a.arm = ''; let x, y, fx, fy;
    if (g && g.cad && g.st === 'play' && g.shots) { const h = ctx.route.holes[g.ord], f = Math.min(1, (S.tick - g.t0) / (g.t1 - g.t0)), o = K.orderOf(g, h), N = o.steps.length, u = f < 0.76 ? f / 0.76 * N : N, kk = Math.min(N - 1, Math.floor(u)); let e = o.steps[kk]; const Y = cfg.shot.yardsPerUnit, spot = (m, j) => { const s = g.shots[m]; return j <= 0 ? [h.tee.x, h.tee.y] : j >= s.length ? [o.rest[m * 2], o.rest[m * 2 + 1]] : [s[j - 1].x / Y, s[j - 1].y / Y]; };
      if (f >= 0.76) { x = h.green.x + 1.5; y = h.green.y - 2.0; fx = h.green.x; fy = h.green.y; }
      else { if (e.m < 0) { const nx = o.steps[kk + 1]; e = nx && nx.m >= 0 ? nx : { m: e.who[0], j: o.hits[kk * g.size + e.who[0]] }; } const p = spot(e.m, e.j), dx = h.green.x - p[0], dy = h.green.y - p[1], l = Math.hypot(dx, dy) || 1; x = p[0] - dx / l * 1.5 + dy / l * 1.5; y = p[1] - dy / l * 1.5 - dx / l * 1.5; fx = p[0]; fy = p[1]; } }
    else if (g && g.cad) { x = g.x - 1.5; y = g.y - 0.9; fx = g.x; fy = g.y; }
    else { x = CADDY.x - 1; y = CADDY.y - 3; if (S.phase === 'after') { x = GATE.x; y = GATE.y; } }
    const far = Math.hypot(x - a.x, y - a.y); if (far < 14) { a.path = [{ x, y }]; a.pi = 0; a.tx = NaN; } else go(a, x, y);
    const there = move(a, g && g.cad ? Math.max(4.4, Math.min(22, far * 1.1)) : 4.4); if (there) { if (fx !== undefined) look(a, fx, fy); return !(g && g.cad); } return false;
  }
  const bag = a => { const s = a.row === 0 || a.row === 7 || a.row === 1; put(a, CELL.bag, a.row === 2 ? -6 : a.row === 6 ? 6 : a.row < 2 || a.row === 7 ? 5 : -5, 21, 1, undefined, !s); };

  /* ---- what just happened, read off the groups: the picture's coins, cards, keys and cups ---- */
  function events(open) {
    const n = S.groups.length; while (was.length < n) was.push({ st: '', sent: false, bev: 0, cart: false, x: 0, y: 0 });
    for (let i = 0; i < n; i++) { const g = S.groups[i], o = was[i];
      if (open && o.st) {
        const c = ACT.get('clerk'), t = ACT.get('starter'), k = ACT.get('attendant'), f = ACT.get(o.st === 'halfway' ? 'grill' : 'cook'), d = [ACT.get('driver'), ACT.get('mate')].filter(q => q && q.on).sort((p, q) => Math.hypot(p.x - g.x, p.y - g.y) - Math.hypot(q.x - g.x, q.y - g.y))[0];
        if (o.st === 'queue' && g.check > 0 && g.st !== 'off' && g.st !== 'queue' && c && c.on) { c.gave = rt + 0.6; for (let m = 0; m < g.size; m++) toss(CELL.coin, c.x + 0.3, c.y - 0.5, 1.1, c.x + 1.2, shopY - 0.8, 1.4, 0.45, m * 0.12); toss(CELL.slip, c.x, c.y - 0.3, 1.3, c.x + (g.x - c.x) * 0.45, c.y + (g.y - c.y) * 0.45, 1, 0.55, 0.1); }
        if (!o.sent && g.sent && t && t.on) { const p = teeBy(g.ord); if (Math.hypot(p.x - t.x, p.y - t.y) < 3) { t.flag = 1.1; t.face = { x: g.x, y: g.y }; } }
        if (o.st === 'keys' && g.cart && k && k.on) { if (Math.hypot(k.x - g.x, k.y - g.y) < 7 && (k.late = T + 0.5) && (k.last = g)) toss(CELL.key, k.x, k.y, 1.1, g.x, g.y, 1.1, 0.4); if (k.cartv && k.st !== 'park' && !k.v) k.cartv.n = Math.max(0, k.cartv.n - g.nc); }
        if ((o.st === 'snack' && !g.ms || o.st === 'halfway' && !g.mh) && g.st === 'toNext' && f && f.on && (f.stay = 0.5) && (f.gave = rt + 0.6)) for (let m = 0; m < g.size; m++) toss(m % 2 ? CELL.cup : CELL.food, f.x, f.y, 1.1, g.x + (m - 1) * 0.7, g.y, 1.1, 0.45, m * 0.08);
        if (g.bev !== o.bev && d && Math.hypot(d.x - g.x, d.y - g.y) < 9) { d.late = T + 0.6; for (let m = 0; m < g.size; m++) toss(CELL.cup, d.x, d.y, 1.1, g.x + (m - 1) * 0.7, g.y + (m % 2) * 0.6, 1.1, 0.45, m * 0.08); toss(CELL.coin, g.x, g.y, 1.1, d.x, d.y, 1.1, 0.5, 0.35); }
        if (o.cart && !g.cart && g.st === 'leave' && k && k.on && S.phase !== 'after') { if (owed.length < 3) owed.push({ x: g.x, y: g.y, n: g.size > 2 ? 2 : 1 }); } }
      o.st = g.st; o.sent = !!g.sent; o.bev = g.bev; o.cart = !!g.cart; }
  }

  /* ---- the golfers, at what stands (guests.js) ---- */
  const NOW = { S: null, ctx: null, T: 0, E: 0, ds: 0, shop: { open: false, to: [] }, lessons: [] };
  const guests = createGuests(K, { now: NOW, actor, go, move, halt, look, set, holds, both, put, toss, solid, rowTo, shotAt, stepsUp: g => stepsUp(g), stack: STACK, racks: () => racks(), free: (x, y) => { if (!gridUp) grid(); return !shutAt(x, y); }, clear: (x0, y0, x1, y1) => { if (!gridUp) grid(); return clear(x0, y0, x1, y1); } });

  /* ---- the day: they come in at dawn, one after another, and go home when it is over ---- */
  const JOBS = { clerk, starter, attendant, cook: cook(SHACK, 'toSnack', 'snack'), grill: cook(HALF, 'toHalfway', 'halfway'), greenskeeper: keeper, range_hand: rangeHand, driver: (a, w) => driver(a, w, 0), mate: (a, w) => driver(a, w, 1), pro: teacher('pro'), putter: teacher('putter'), seller }, IN = {};
  const postOf = r => (r === 'clerk' ? till() : r === 'starter' ? teeBy(ctx.route.plan[0]) : r === 'attendant' ? { x: BARN.x + 3.4, y: BARN.y + 1.6 } : r === 'cook' ? SHACK.hatch : r === 'grill' ? HALF.hatch : r === 'greenskeeper' ? SHED : r === 'range_hand' ? { x: STACK.x - 1.5, y: STACK.y - 0.5 } : r === 'driver' || r === 'mate' ? { x: DEPOT(r === 'mate' ? 1 : 0).x + 1.3, y: DEPOT(r === 'mate' ? 1 : 0).y - 1 } : r === 'gm' ? { x: CT.x + 3.8, y: CT.y - 4.2 } : r === 'seller' ? { x: RACKS[0].x + 0.8, y: KEEPY } : r === 'putter' ? { x: map.puttingGreen.x + 1.4, y: map.puttingGreen.y - map.puttingGreen.r - 0.7 } : { x: RG.x + RG.w / 2 + 1.2, y: RG.y + RG.d / 2 - 1.7 });
  function enter(a, p) { go(a, p.x, p.y); return move(a, 5); }
  function leaves(a) { go(a, GATE.x, GATE.y); return move(a, 4.6); }
  function worker(role, i, fresh, late) {
    let a = ACT.get(role); const p = postOf(role), early = role === 'greenskeeper';
    if (!a) { ACT.set(role, a = actor(role, 231 + i, p.x, p.y)); a.look = role === 'gm' ? () => lookA(4310, K.suit) : role === 'mate' ? () => lookA(947, UNIFORM) : () => lookA(S.crew && S.crew[role] ? S.crew[role].look : 901 + i, K.wear(role)); a.r = 4;
      if (fresh && !early) { a.x = GATE.x + (i % 3 - 1) * 0.8; a.y = GATE.y - (i % 2) * 0.8; a.in = T + i * 0.7; a.on = false; } else if (late) a.on = false; else if (S.phase === 'after') a.go = T + 3; }
    return a;
  }
  function people(S1, ctx1, alpha, time) {
    S = S1; ctx = ctx1; rt = time; const t = (S.tick + alpha) / TICK, d = S.seed + ':' + S.no + ':' + (S.land || '');
    if (d !== day) { day = d; ACT.clear(); UP2.clear(); RUN[0] = RUN[1] = null; runAt = -1; CADS.clear(); was = []; owed = []; lawn = null; T = t; for (const k in DONE) delete DONE[k]; seenDay = false; }
    ds = Math.max(0, Math.min(4, t - T)); rd = K.dt(); T = Math.max(t, T); if (ds > 0) E += rd;
    nBox = nStr = nHeld = 0; NOW.shop = K.shop(S); NOW.lessons = K.lessons(S, ctx.cfg); if (!gridUp) grid(); K.work(S, ctx, WK);
    const fresh = !seenDay && S.phase === 'dawn' && S.tick < 60, late = !seenDay && S.phase === 'after'; events(seenDay);
    one('mate', 20, S.staff.driver && S.open.length >= 18, fresh, late); let i = -1; for (const role in cfg.economy.staff) { i++; one(role, i, S.staff[role], fresh, late); } one('gm', ++i, S.gm > 0, fresh, late);
    seenDay = true;
    /* run fast, a frame is a good part of a second: they are walked through it in slices, so nobody cuts a corner */
    { const all = ds, end = T, n = Math.max(1, Math.ceil(ds / 0.2)); NOW.S = S; NOW.ctx = ctx; NOW.E = E; ds = NOW.ds = all / n; for (let q = 1; q <= n; q++) { T = NOW.T = end - all + ds * q; guests.step(); } ds = all; T = end; guests.draw(); }
    /* the caddies that are out */
    for (const g of S.groups) if (g.cad && !CADS.has(g.id)) { const a = actor('caddie' + g.id, 440 + g.id, CADDY.x - 1.5 + g.id % 3, CADDY.y - 3); a.look = () => lookA(640 + (g.id % 5) * 7, K.bib()); CADS.set(g.id, a); }
    for (const [id, a] of CADS) { a.moving = false; if (caddie(a, group(id))) CADS.delete(id); else { a.v = null; set(a); } }
    for (const o of owed) if (!(ACT.get('attendant') || {}).parks || o !== owed[0]) { for (let c = 0; c < o.n; c++) gcart(o.x - 2.9 * c, o.y, 1, 0); }
    if (lawn && lawn.k0 >= 0) mown(lawn, lawn.q); for (const ord in DONE) if ((!lawn || lawn.ord !== +ord)) { const g = ctx.route.holes[ord]; if (g && inView(g.green.x, g.green.y, 4)) mown(DONE[ord], 1e9); }
    for (const [r, id, H] of KITCHENS) if (S.staff[r] && S.pads[id] && S.pads[id].st === 'done' && inView(H.grill.x, H.grill.y, 3)) solid('grill', H.grill.x, H.grill.y, 0, 1, 0);
    if (S.pads.driving_range && S.pads.driving_range.st === 'done' && inView(STACK.x, STACK.y, 3)) for (let b = 0; b < Math.min(12, S.baskets); b++) solid('basket', STACK.x + (b % 4) * 0.62, STACK.y + (b % 4 % 2) * 0.1, 0, 1, Math.floor(b / 4) * 0.5);
    if (!K.mapOn()) for (const r of racks()) if (inView(r.x, r.y, 3)) { solid(r.kind, r.x, r.y, 0, 1, 0); shadow(r.x, r.y, 0.85); }
    box.count = nBox; stripes.count = K.mapOn() ? 0 : nStr; for (const m of [box, stripes]) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  }
  function one(role, i, hired, fresh, late) {
    if (!hired) { const a = ACT.get(role); if (a) ACT.delete(role); return; }
    const a = worker(role, i, fresh, late), w = WK[role === 'mate' ? 'driver' : role] || (IN[role] = IN[role] || { at: false, k: 0, left: 9 }); a.moving = false; a.busy = false; a.hold = null; a.pose = ''; a.arm = '';
    if (!a.kit && (role === 'driver' || role === 'mate')) { const p = DEPOT(role === 'mate' ? 1 : 0); a.kit = machine('bev', p.x, p.y, -0.8, 0.6); }   // parked by the shack from the first light
    if (!a.on) { if (a.in && T >= a.in) { a.on = true; } else { if (a.kit) drive(a.kit); if (role !== 'range_hand' || !w.at) return; a.on = true; a.in = 0; } }
    if (a.in) { if (enter(a, postOf(role)) || S.phase !== 'dawn' && w.at) { a.in = 0; halt(a); } }
    else if (S.phase === 'after' && !(role === 'range_hand' && w.at)) { const m = a.kit; if (m && !a.free) JOBS[role](a, w); else { if (!a.go) a.go = T + 1 + i * 0.7; if (a.v) { a.v.n = 0; off(a); } if (T > a.go && leaves(a)) { a.on = false; a.in = 0; } } }
    else if (role === 'gm') manager(a);
    /* run fast, a frame is a good part of a second: the driver's getting on, off and away is taken in steps of a tenth */
    else if (a.kit && a.kit.kind === 'bev' && ds > 0.12) { const all = ds, end = T, n = Math.ceil(ds / 0.1); let went = false; ds = all / n; for (let q = 1; q <= n; q++) { T = end - all + ds * q; a.moving = false; JOBS[role](a, w); went = went || a.moving; } ds = all; T = end; a.moving = went; }
    else JOBS[role](a, w);
    if (role === 'greenskeeper' && a.kit && S.phase !== 'after') a.free = false;
    for (const v of [a.kit, a.v !== a.kit ? a.v : null, a.cartv && a.cartv !== a.v && a.cartv.n ? a.cartv : null]) if (v) { v.run = v.run && a.moving; drive(v); }
    if (a.on) set(a);
  }

  /* a green as it is shown: on its way up to what the sim will make it, as far as the mower has got */
  function shine(ord, v) { const w = WK.greenskeeper, l = lawn; if (S && S.phase === 'dawn' && S.staff.greenskeeper && l && l.ord === +ord) DONE[ord] = l; if (!w || !w.at || !l || l.ord !== +ord || l.k0 < 0 || !(w.to > v)) return v; return v + (w.to - v) * Math.min(1, l.q / l.len); }
  return { people, props, shine, takes, stepsUp, guests, caddiesOut: () => S ? S.cadOut : 0, parked: () => owed.reduce((n, o) => n + o.n, 0), stale() { gridUp = false; },
    state() { const o = {}; for (const [r, a] of ACT) if (r !== 'mate') o[r] = { on: a.on, x: a.x, y: a.y, yaw: a.v && a.v.on === a ? Math.atan2(a.v.dx, -a.v.dy) : a.want, busy: a.busy, moving: a.moving, rides: a.v && a.v.on === a ? a.v.kind : '', pose: a.pose, arm: a.arm, col: a.near ? a.col : -1, row: a.row, st: a.st, work: (WK[r] || {}).at || false, g: (WK[r] || {}).g || 0, k: (WK[r] || {}).k || 0 }; o.bevs = ['driver', 'mate'].map(r => ACT.get(r)).filter(a => a && a.kit).map(a => ({ x: a.kit.x, y: a.kit.y, shown: !!a.kit.shown, ax: a.x, ay: a.y, arm: a.arm, col: a.near ? a.col : -1 })); o.caddies = [...CADS.values()].map(a => ({ x: a.x, y: a.y, arm: a.arm })); return o; } };
}
