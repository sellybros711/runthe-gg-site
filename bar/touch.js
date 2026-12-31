/* Run The Pub: the room is what you tap. The taps, the washer, the phone, a dirty table: each is a thing in the room with its own outline, and what
 * needs you glows (the owner, 2026-12-24: "all had glowing pulsing borders when you had to click them", "just get rid of the buttons as much as we can").
 *
 * Three parts. `thingsOf` says what can be tapped tonight and where it stands. `needs` says which of them want you now, and is worked out from the night
 * alone, so a test can ask it. `createGlow` finds each thing's shape as the camera sees it and draws the light round it, all of them in one draw call.
 * `play.js` asks for this file, puts the little names over the glow, and sends the commands. Nothing here changes a night. */
import * as THREE from './three.min.js?v=1';
import { glassFor, groupLines, groupOf, stationOpen, covers, owes, dirty, messCovered, standAt, canBell, bellFor, agentIn, cashSeat, shopNow, asksNow } from './sim.js?v=144';
import { placeOf } from './map.js?v=75';

/* somebody has left it to you and you have not picked: nothing is lit or counted for them, or the room would give the answer away */
const yours = (p) => asksNow(p) && !p.ch.d && !!p.ch.best;
/* still owed from the tray: guests whose order you took, less what is already poured */
export function owedOf(S, ctx, dk) {
  const held = S.player.tray.filter(c => c.d === dk).length;
  if (!S.rules) return Math.max(0, S.patrons.filter(p => p.seat >= 0 && p.state === 'want' && p.taken && p.want === dk && !S.staff.some(V => covers(ctx, V, p))).length - held);
  return Math.max(0, S.patrons.reduce((n, p) => n + (p.state === 'want' && p.taken && !yours(p) && !S.staff.some(V => V.claimed.includes(p.id)) && !(p.place < 0 && S.staff.some(V => covers(ctx, V, p))) ? owes(ctx, p).filter(d => d === dk).length : 0), 0) - held);
}

/* WHAT CAN BE TAPPED, and where. `boxes` hold the thing in the room: [west, east, south, north] in the sim's metres and [low, high] in the room's own.
   Whatever is built inside them is its shape, so a new level or a new tap is outlined as it is. The keys are the desktop's. */
const KEY = { taps: 1, shots: 2, rail: 3, sink: 4, wash: 5, pass: 6, phone: 7, cocktails: 8, fridge: 9, shelf: 0 };
const TOP = 1.106;   // just over the bar top
export function thingsOf(ctx, built, cfg, layout) {
  const m = ctx.map, c = m.counter, st = m.stations, out = [], G = cfg.menu.groups;
  const add = (id, name, boxes, more) => out.push({ id, name, boxes, key: KEY[id], ...more });
  const bar = (y, half, wide = 0.62) => [c.x0 - 0.12, c.x0 + wide, y - half, y + half, TOP, 2.4];
  add('ice', 'Ice', [[c.x0 - 0.1, c.x0 + 0.62, st.ice.y - 0.46, st.ice.y + 0.46, 1.0, 1.6]]);
  add('wash', 'Washer', [[0.6, 1.3, st.wash.y - 0.52, st.wash.y + 0.52, 0.03, 1.2]]);
  const ys = groupLines(ctx, 'taps').map(l => st[l].y);
  add('taps', G.taps.name, [[c.x0 - 0.12, c.x0 + 0.42, Math.min(...ys) - 0.28, Math.max(...ys) + 0.28, 1.085, 2.2]]);
  if (built.cocktails) add('cocktails', G.cocktails.name, [bar(st.ck0.y, 0.36)]);
  add('shots', G.shots.name, [bar(st.shot.y, 0.4, 0.46)], { bottles: ['shot'] });
  if (groupLines(ctx, 'rail').length) add('rail', G.rail.name, [bar(st.mix0.y, 0.36, 0.5)], { bottles: ['rail'] });
  if (groupLines(ctx, 'rail').length) add('corner', 'Test corner', [[0.08, 0.68, 6.78, 7.66, 0.94, 1.45]]);
  add('sink', 'Water', [bar(st.sink.y, 0.41)]);
  if (built.shelf) add('shelf', G.shelf.name, [[0.1, 0.62, st.rocks0.y - 0.6, st.rocks0.y + 0.6, 1.5, 1.75], bar(st.rocks0.y, 0.44, 0.5)]);
  add('phone', 'Phone', [[0, 0.42, st.phone.y - 0.3, st.phone.y + 0.3, 1.452, 1.75]]);
  if (built.wine) add('fridge', G.fridge.name, [[0.5, 0.95, st.wine0.y - 0.54, st.wine0.y + 0.54, 0, 1.02]]);
  if (built.kitchen) add('pass', 'Kitchen', [[0.05, 2.25, 13.85, 14.5, 0.98, 2.6]]);
  add('sign', 'Open sign', [[m.doorIn[0] - 1.3, m.doorIn[0] + 1.3, -0.4, 0.3, 2.62, 5]]);
  add('till', 'Have one', [bar(st.phone.y, 0.32, 0.66)]);
  add('bell', 'Bell', [[c.x0 + 0.05, c.x0 + 0.5, BELL_Y - 0.16, BELL_Y + 0.16, TOP, 1.5]]);
  /* the floor behind the bar beside a station is the station's too: a finger there means it. [x, x, y] in metres, one a line at the taps */
  const side = { ice: c.x0, taps: c.x0, cocktails: c.x0, shots: c.x0, rail: c.x0, sink: c.x0, till: c.x0, wash: 0.9, phone: 0.5, shelf: 0.6, fridge: 0.9 };
  for (const t of out) if (side[t.id]) t.lane = (t.id === 'taps' ? ys : [(t.boxes[t.boxes.length - 1][2] + t.boxes[t.boxes.length - 1][3]) / 2]).map(y => [side[t.id], /till|phone/.test(t.id) ? 1.4 : 0.8, y]);
  /* every seat that can be left dirty: a table is one thing, chairs and all */
  const seen = new Set();
  ctx.seats.forEach((s, i) => {
    if (!s.table) { add('s' + i, 'Clear', [[s.x - 0.3, s.x + 0.3, s.y - 0.3, s.y + 0.3, 0.03, 1.4]], { seat: i }); return; }
    if (seen.has(s.table)) return; seen.add(s.table);
    const it = layout.items.find(o => o.uid === s.table), d = it && cfg.items[it.id], q = d && placeOf(m, d, it); if (!q) return;
    add('t' + s.table, 'Clear', [[q.x0 - 0.1, q.x0 + q.cw + 0.1, q.y0 - 0.1, q.y0 + q.cd + 0.1, 0.05, 1.9]], { seat: i, wide: 1 });
  });
  return out;
}
export const BELL_Y = 3.45;   // the brass bell on the end of the bar (room.js stands it there)
export const seatThing = (ctx, i) => ctx.seats[i].table ? 't' + ctx.seats[i].table : 's' + i;
/* the station a drink is poured at, as a thing */
const thingFor = (ctx, d) => { if (d === 'water') return 'sink'; for (const id in ctx.map.stations) if (ctx.map.stations[id].drink === d) return groupOf(ctx.cfg, id); return null; };

/* WHAT NEEDS YOU NOW: { thing: { k, n, up, go } }. k is 2 for the next step (the goal line's own, `g`) and 1 for anything else that is worth a trip.
   n is what its button used to say. A thing that is not here does not glow. A count with k 0 is only a count: a wash running, a plate cooking. */
export function needs(S, ctx, g) {
  const out = {}, cfg = ctx.cfg, P = S.player;
  const say = (id, k, n = '', more) => { const o = out[id]; if (!o) out[id] = { k, n, ...more }; else { o.k = Math.max(o.k, k); if (n) o.n = n; Object.assign(o, more); } };
  if (S.phase === 'open' && !agentIn(S)) say(S.iced ? 'sign' : 'ice', 2);
  /* the test corner, while the shop is open: a question of the crew's, or a drink that is ready for its name */
  if (shopNow(S)) { const p = S.lab && S.lab.p; if (p && (p.n > 2 || p.n > 0 && !p.d[p.n - 1])) say('corner', 1, p.n > 2 ? 'Ready' : '?'); return out; }
  if (S.phase !== 'service' && S.phase !== 'last' && S.phase !== 'closing') return out;
  if (P.at || S.fight || S.choice) return out;
  for (const id in cfg.menu.groups) { let n = 0; for (const l of groupLines(ctx, id)) n += owedOf(S, ctx, ctx.map.stations[l].drink); if (n) say(id, 1, String(n)); }
  { const n = owedOf(S, ctx, 'water'); if (n) say('sink', 1, String(n)); }
  /* the washer: a clean rack waiting, empties in your arms or in its bin, or the seconds left on a cycle */
  const W = S.washer, theirs = S.staff.length > 0 && messCovered(S, ctx, 0);
  if (W.ready) say('wash', theirs ? 0 : 1, 'Clean', { up: 1 });
  else if (W.t > 0) say('wash', 0, Math.ceil(W.t) + 's'); else if (S.bin.length) say('wash', theirs ? 0 : 1, S.bin.length + ' in');
  if (P.dirty.length) say('wash', 1, W.ready || W.t > 0 ? '' : String(P.dirty.length + S.bin.length));
  if (ctx.built.kitchen) {
    const up = S.kitchen.filter(k => k.ready).length, on = S.kitchen.length;
    if (on) say('pass', up && !S.rules ? 1 : 0, up ? up + ' up' : on + ' on', { up: up > 0 });
    if (!S.hires.cook && on < cfg.food.tickets && S.patrons.some(p => p.state === 'want' && p.taken && !p.fired && (cfg.drinks[p.want] || {}).kind === 'food')) say('pass', 1);
  }
  { const n = S.patrons.filter(p => p.state === 'ride').length; if (n && !S.staff.some(V => V.role === 'security' || V.job === 'door')) say('phone', 1, n > 1 ? String(n) : ''); }
  for (let i = 0; i < ctx.seats.length; i++) if (S.rules ? dirty(S, ctx, i) : S.mess[i]) say(seatThing(ctx, i), messCovered(S, ctx, i) ? 0 : 1, '', { cash: S.cash[cashSeat(ctx, i)] || 0, seat: i });
  /* the bell, once somebody has waited on you a while and there is a hire to send */
  if (canBell(S, ctx) && S.bells.length < cfg.share.bells) { const p = bellFor(S, ctx); if (p && p.pat < p.patMax * 0.45) say('bell', 1); }
  /* THE NEXT STEP. A guest's order lights where it is poured, as well as the guest */
  if (g && g.act === 'use') {
    if (g.k === 'st') say(groupOf(cfg, g.id) || g.id, 2);
    else if (g.k === 'm') say(seatThing(ctx, g.id), 2, '', { seat: g.id });
    else if (g.k === 'p') {
      const p = S.patrons.find(q => q.id === g.id);
      if (g.verb === 'cab') say('phone', 2);
      else if (g.verb === 'glass' && p && p.seat >= 0) say(seatThing(ctx, p.seat), 2, '', { go: ['p', p.id, 'glass'] });
      else if (p && p.taken && p.state === 'want' && (!S.rules || standAt(ctx, p))) {
        if ((cfg.drinks[p.want] || {}).kind === 'food') { if (!p.fired) say('pass', 2); }
        else { const have = P.tray.map(c => c.d), miss = owes(ctx, p).filter(d => { const i = have.indexOf(d); if (i >= 0) { have.splice(i, 1); return false; } return true; }), wet = miss.find(d => { const r = glassFor(cfg, cfg.drinks[d]); return !r || S.clean[r] > 0 || P.glass === r; }); if (wet) { const id = thingFor(ctx, wet); if (id) say(id, 2); } }
      }
    }
  }
  return out;
}

/* ---------------------------------------------------------------- the light
   A thing's shape is found once: its triangles laid flat the way the camera looks (it never turns while you play), filled in, and measured outward from
   the edge into one small sheet all the things share. From then on a glow is one flat card with that sheet on it, and all of them are one draw call.
   The same sheet answers a tap: how many pixels from the thing the finger was. */
const PX = 40, PAD = 18, FAR = 18, SHEET = 1024, MOST = 48;   // dots a metre, dots of room round a shape, how far out the sheet can tell, its size, the cards
const INF = 1e9;
/* how far each dot is from the nearest one that is set (Felzenszwalb's two passes) */
function reachOf(src, w, h, want) {
  const f = new Float32Array(w * h), n = Math.max(w, h), v = new Int32Array(n), z = new Float32Array(n + 1), a = new Float32Array(n), d = new Float32Array(n);
  for (let i = 0; i < f.length; i++) f[i] = src[i] === want ? 0 : INF;
  const pass = (len) => { let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < len; q++) { let s; do { const r = v[k]; s = (a[q] + q * q - a[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + a[v[k]]; } };
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) a[y] = f[y * w + x]; pass(h); for (let y = 0; y < h; y++) f[y * w + x] = d[y]; }
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) a[x] = f[y * w + x]; pass(w); for (let x = 0; x < w; x++) f[y * w + x] = Math.sqrt(d[x]); }
  return f;
}
export function createGlow(world, room) {
  const { R, U, C, K } = room, sheet = new Uint8Array(SHEET * SHEET), tex = new THREE.DataTexture(sheet, SHEET, SHEET, 1028);   // 1028 is one channel
  tex.magFilter = tex.minFilter = 1006; tex.generateMipmaps = false;   // 1006 is linear
  const quad = new THREE.PlaneGeometry(1, 1), geo = new THREE.InstancedBufferGeometry(); geo.index = quad.index; geo.setAttribute('position', quad.attributes.position);
  const at = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3), size = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 2), 2), uv = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4), how = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3);
  for (const [n, a] of [['aAt', at], ['aSize', size], ['aUv', uv], ['aHow', how]]) { a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, a); }
  const u = { uTex: { value: tex }, uR: { value: R }, uU: { value: U }, uPpm: { value: 44 }, uT: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: u,
    vertexShader: `attribute vec3 aAt; attribute vec2 aSize; attribute vec4 aUv; attribute vec3 aHow; uniform vec3 uR; uniform vec3 uU; varying vec2 vU; varying vec3 vHow;
      void main() { vHow = aHow; vU = mix(aUv.xy, aUv.zw, position.xy + 0.5); gl_Position = projectionMatrix * viewMatrix * vec4(aAt + uR * position.x * aSize.x + uU * position.y * aSize.y, 1.0); }`,
    /* aHow: how strong the light is (fading in and out), 1 for the next step, and how lately it was tapped */
    fragmentShader: `uniform sampler2D uTex; uniform float uPpm; uniform float uT; varying vec2 vU; varying vec3 vHow;
      vec4 over(vec4 a, vec3 c, float k) { return vec4(mix(a.rgb, c, k), a.a + k * (1.0 - a.a)); }
      void main() {
        float d = (texture2D(uTex, vU).r - 0.5) * ${(2 * FAR / PX).toFixed(3)} * uPpm;   /* pixels outside the edge, less than none within it */
        float big = vHow.y, p = 0.5 + 0.5 * sin(uT * mix(2.3, 4.4, big)); p = mix(0.62, p, step(0.0, uT)); p = max(p, vHow.z);
        float w = mix(1.6, 2.1, big) + p * mix(0.4, 1.3, big) + vHow.z * 2.0, far = mix(6.0, 11.0, big) * (0.75 + 0.45 * p);
        float hot = 0.0; vec4 c = vec4(1.0, 0.66, 0.2, 0.0);
        float halo = exp(-max(0.0, d - w) / far * 2.6) * mix(0.42, 0.8, big) * (0.45 + 0.55 * p) * smoothstep(${(FAR * 0.95 / PX).toFixed(3)} * uPpm, ${(FAR * 0.6 / PX).toFixed(3)} * uPpm, d);
        c.a = d > 0.0 ? halo : (mix(0.05, 0.1, big) + mix(0.05, 0.13, big) * p + vHow.z * 0.3) + 0.25 * exp(d / 4.0);
        /* a thin dark line outside the bright one: it holds the edge where the wood behind is as warm as the light */
        c = over(c, vec3(0.22, 0.09, 0.02), 0.72 * smoothstep(w + 2.8, w + 1.4, d) * smoothstep(w - 0.8, w + 0.4, d));
        c = over(c, mix(vec3(1.0, 0.84, 0.5), vec3(1.0, 0.96, 0.78), 0.35 + 0.65 * max(big * p, vHow.z)), smoothstep(w + 0.7, w - 0.3, d) * smoothstep(-1.1, -0.1, d) * mix(0.92, 1.0, big));
        gl_FragColor = vec4(c.rgb, c.a * vHow.x);
        if (gl_FragColor.a < 0.004) discard;
      }` });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 900; mesh.visible = false; world.add(mesh);   // the cards are placed in true metres, so the group's own scale is left out in the shader
  const shapes = new Map(), lights = new Map(); let px = 0, py = 0, row = 0, key = '', list = [], fresh = false;
  const v = new THREE.Vector3(), mt = new THREE.Matrix4(), inv = new THREE.Matrix4();
  function wipe() { shapes.clear(); px = py = row = 0; sheet.fill(255); fresh = true; }
  /* every triangle of the room that is inside the thing's boxes (a plank running through belongs to the bar), flat to the camera: [across, up, ...] in metres */
  function trace(t) {
    const pts = []; let far = 0, n = 0;
    const flat = (x, y, z) => { v.set(x * K, y * K, z * K); pts.push(v.dot(R), v.dot(U)); far += v.dot(C); n++; };
    const B = t.boxes.map(([x0, x1, y0, y1, h0, h1]) => [(x0 - 4) / K, (x1 - 4) / K, (7 - y1) / K, (7 - y0) / K, h0, h1]);
    inv.copy(world.matrixWorld).invert();
    for (const root of room.parts()) if (root) { root.updateWorldMatrix(true, true); root.traverse(o => {   // it may have been built this very frame, and not know yet where it stands
      if (!o.isMesh || !o.visible || o.isInstancedMesh || o.isSprite || !o.geometry.attributes.position || o.material.isShaderMaterial) return;
      const P = o.geometry.attributes.position.array, I = o.geometry.index && o.geometry.index.array, m = I ? I.length : P.length / 3; mt.multiplyMatrices(inv, o.matrixWorld); const e = mt.elements, still = e[0] === 1 && e[5] === 1 && !e[12] && !e[13] && !e[14];
      const c = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (let i = 0; i < m; i += 3) {
        for (let j = 0; j < 3; j++) { const q = (I ? I[i + j] : i + j) * 3, x = P[q], y = P[q + 1], z = P[q + 2]; if (still) { c[j * 3] = x; c[j * 3 + 1] = y; c[j * 3 + 2] = z; } else { c[j * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; c[j * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; c[j * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; } }
        const x0 = Math.min(c[0], c[3], c[6]), x1 = Math.max(c[0], c[3], c[6]), y0 = Math.min(c[1], c[4], c[7]), y1 = Math.max(c[1], c[4], c[7]), z0 = Math.min(c[2], c[5], c[8]), z1 = Math.max(c[2], c[5], c[8]);
        for (const b of B) if (x0 > b[0] && x1 < b[1] && z0 > b[2] && z1 < b[3] && y0 > b[4] && y1 < b[5]) { for (let j = 0; j < 9; j += 3) flat(c[j], c[j + 1], c[j + 2]); break; }
      }
    }); }
    /* the bottles are drawn by themselves: each is a tall narrow card here */
    for (const b of room.bottles()) for (const q of B) if (b.x > q[0] && b.x < q[1] && b.z > q[2] && b.z < q[3] && b.y > q[4] - 0.12 && b.y < q[5]) for (const [r, h0, h1] of [[0.05, 0, 0.2], [0.02, 0.2, 0.31]]) {
      const a = [b.x - r * R.x, b.z - r * R.z], d = [b.x + r * R.x, b.z + r * R.z]; flat(a[0], b.y + h0, a[1]); flat(d[0], b.y + h0, d[1]); flat(d[0], b.y + h1, d[1]); flat(a[0], b.y + h0, a[1]); flat(d[0], b.y + h1, d[1]); flat(a[0], b.y + h1, a[1]);
    }
    return n ? { pts, far: far / n } : null;
  }
  const cut = document.createElement('canvas'), g = cut.getContext('2d', { willReadFrequently: true });
  function make(t) {
    const s = trace(t); if (!s) { shapes.set(t.id, null); return null; }
    let r0 = INF, r1 = -INF, u0 = INF, u1 = -INF; for (let i = 0; i < s.pts.length; i += 2) { r0 = Math.min(r0, s.pts[i]); r1 = Math.max(r1, s.pts[i]); u0 = Math.min(u0, s.pts[i + 1]); u1 = Math.max(u1, s.pts[i + 1]); }
    const w = Math.min(400, Math.ceil((r1 - r0) * PX) + PAD * 2), h = Math.min(400, Math.ceil((u1 - u0) * PX) + PAD * 2);
    if (px + w > SHEET) { px = 0; py += row + 1; row = 0; } if (py + h > SHEET) { shapes.set(t.id, null); return null; }
    if (cut.width < w || cut.height < h) { cut.width = Math.max(cut.width, w); cut.height = Math.max(cut.height, h); }
    g.clearRect(0, 0, cut.width, cut.height); g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 0.8; g.beginPath();
    const X = (i) => (s.pts[i] - r0) * PX + PAD, Y = (i) => (s.pts[i + 1] - u0) * PX + PAD;
    for (let i = 0; i < s.pts.length; i += 6) { const a = [X(i), Y(i)], b = [X(i + 2), Y(i + 2)], c = [X(i + 4), Y(i + 4)], turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0, [p, q] = turn ? [c, b] : [b, c]; g.moveTo(a[0], a[1]); g.lineTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.closePath(); }
    g.fill(); g.stroke();
    const im = g.getImageData(0, 0, w, h).data, on = new Uint8Array(w * h); for (let i = 0; i < on.length; i++) on[i] = im[i * 4 + 3] > 110 ? 1 : 0;
    /* close the small gaps, then fill what nothing outside can get to: a table and its chairs are one shape, with one edge */
    const shut = t.wide ? 7 : 3; { const d = reachOf(on, w, h, 1); for (let i = 0; i < on.length; i++) on[i] = d[i] <= shut ? 1 : 0; const e = reachOf(on, w, h, 0); for (let i = 0; i < on.length; i++) on[i] = e[i] > shut ? 1 : 0; }
    const out = new Uint8Array(w * h), go = [0]; out[0] = 1; while (go.length) { const i = go.pop(), x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < out.length && !out[j] && !on[j]) { out[j] = 1; go.push(j); } }
    const a = reachOf(out, w, h, 0), b = reachOf(out, w, h, 1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, d = out[i] ? a[i] - 0.5 : 0.5 - b[i]; sheet[(py + y) * SHEET + px + x] = Math.max(0, Math.min(255, Math.round((d / FAR * 0.5 + 0.5) * 255))); }
    const q = { id: t.id, x: px, y: py, w, h, r: (r0 + r1) / 2, u: (u0 + u1) / 2, half: [(r1 - r0) / 2, (u1 - u0) / 2], at: new THREE.Vector3() };
    /* the canvas rounds the far edges up: the card is as big as the dots it shows */
    q.r = r0 + (w / 2 - PAD) / PX; q.u = u0 + (h / 2 - PAD) / PX;
    q.at.addScaledVector(R, q.r).addScaledVector(U, q.u).addScaledVector(C, s.far); q.sim = [q.at.x + 4, 7 - q.at.z, q.at.y / K];
    px += w + 1; row = Math.max(row, h); shapes.set(t.id, q); fresh = true; return q;
  }
  const shape = (t) => shapes.has(t.id) ? shapes.get(t.id) : make(t);
  return {
    /* the things there are tonight, and a name for how the room stands: when it changes the shapes are found again */
    set(things, k) { list = things; if (k !== key) { key = k; wipe(); } },
    /* one more shape is found each quiet frame, so the first tap waits for none of them */
    idle() { const t = list.find(t => !shapes.has(t.id)); if (t) make(t); return !t; },
    ready: () => list.every(t => shapes.has(t.id)),
    shape,
    /* pixels from a spot on the screen to the thing, 0 on it. `mid` is where the shape's middle is drawn */
    away(t, x, y, mid) {
      const q = shape(t); if (!q) return INF; const ppm = room.ppm(), dx = (x - mid.x) / ppm * PX + q.w / 2, dy = -(y - mid.y) / ppm * PX + q.h / 2;
      const ix = Math.max(0, Math.min(q.w - 1, Math.round(dx))), iy = Math.max(0, Math.min(q.h - 1, Math.round(dy)));
      const d = (sheet[(q.y + iy) * SHEET + q.x + ix] / 255 - 0.5) * 2 * FAR + Math.hypot(dx - ix, dy - iy); return Math.max(0, d) / PX * ppm;
    },
    /* the light: `on` is { thing: strength 1 or 2, or 3 }: 3 is a station you wait at, and its light breathes. It comes up and goes down softly. `calm` holds it steady */
    draw(on, taps, time, dt, calm) {
      let n = 0; u.uPpm.value = room.ppm(); u.uT.value = calm ? -1 : time;
      for (const t of list) {
        const want = on ? on[t.id] || 0 : 0, tapped = taps[t.id] != null ? Math.max(0, 1 - (time - taps[t.id]) / 0.35) : 0; let L = lights.get(t.id);
        if (!want && !L && !tapped) continue; if (!L) lights.set(t.id, L = { a: 0, big: want > 1 ? 1 : 0 });
        L.a += ((want ? 1 : 0) - L.a) * Math.min(1, dt * (want ? 7 : 9)); if (want) L.big += ((want > 1 ? 1 : 0) - L.big) * Math.min(1, dt * 6);
        if (!want && L.a < 0.01 && !tapped) { lights.delete(t.id); continue; }
        const q = shape(t); if (!q || n >= MOST) continue;
        at.setXYZ(n, q.at.x, q.at.y, q.at.z); size.setXY(n, q.w / PX, q.h / PX); uv.setXYZW(n, q.x / SHEET, q.y / SHEET, (q.x + q.w) / SHEET, (q.y + q.h) / SHEET); const slow = want > 2 ? (calm ? 0.45 : 0.45 + 0.45 * Math.sin(time * 3.9)) : 0; how.setXYZ(n, Math.max(L.a, tapped), L.big, Math.max(slow, calm ? 0 : tapped)); n++;
      }
      if (fresh) { fresh = false; tex.needsUpdate = true; }
      mesh.visible = n > 0; geo.instanceCount = n; if (n) for (const a of [at, size, uv, how]) a.needsUpdate = true;
    },
    hide() { mesh.visible = false; }, lit: () => mesh.visible,
  };
}
