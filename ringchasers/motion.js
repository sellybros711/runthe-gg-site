/* RUN THE RAFTERS: HOW THINGS MOVE.
   Everything that moves is worked out sixty times a second, however fast the screen is, and drawn part way between the last two of those.
   A place is a number with a fraction; it meets the pixel grid once, when it is drawn (the stage's own fine pixels, see COURT.stage).
   A man is told where to be. He speeds up, runs, slows down, turns the way he goes, and his feet turn over by the ground he covers. */
(function () {
const H = 1 / 60, TAU = Math.PI * 2, { POSE, STRIDE, hand, mid, size } = PPL, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = p => p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p), out = p => p >= 1 ? 1 : 1 - Math.pow(1 - p, 3), wrap = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
const mq = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)'), SE = Math.sin(.42), CE = Math.cos(.42), GRAV = 430;
/* a clock that ticks at 1/60 whatever it is fed. Gives how far we are into the next tick, 0 to 1 */
function clock() { let acc = 0; return { run(dt, step) { acc = Math.min(acc + dt, .3); while (acc >= H - 1e-6) { step(H); acc -= H; } if (acc < 0) acc = 0; return acc / H; } }; }
/* a value that follows another without ever jerking: no overshoot. w: how keen */
class Glide { constructor(x, w) { this.x = this.p = x; this.v = 0; this.w = w; } step(to, h) { this.p = this.x; const e = Math.exp(-this.w * h), d = this.x - to, k = (this.v + this.w * d) * h; this.v = (this.v - this.w * k) * e; this.x = to + (d + k) * e; } at(a) { return this.p + (this.x - this.p) * a; } set(x) { this.x = this.p = x; this.v = 0; } }

/* ---------- WHAT A BODY CAN DO: [pose, seconds to get into it, seconds to stay] ---------- */
const CLIP = {
  pass: [['wind', .08, .03], ['pass', .05, .11], ['passB', .07, .07]], catch: [['catch', .08, .07], ['chest', .1, .04]], jab: [['jab', .1, .12], ['chest', .1, .02]],
  shot: [['gather', .12, .05], ['rise', .11, 0], ['release', .06, .12], ['follow', .08, .14], ['land', .07, .08], ['idle', .16, 0]],
  layup: [['plant', .06, .05], ['layupA', .09, .03], ['layup', .08, .08], ['layupB', .07, .12], ['land', .07, .09], ['idle', .14, 0]],
  dunk: [['load', .07, .07], ['cock', .1, .1], ['dunk', .06, .04], ['hang', .05, .1], ['hangB', .1, .1], ['hang', .09, .04], ['land', .1, .12], ['idle', .16, 0]],
  finger: [['plant', .06, .05], ['fingerA', .09, .03], ['finger', .08, .08], ['fingerB', .07, .12], ['land', .07, .09], ['idle', .14, 0]], reverse: [['plant', .06, .05], ['revA', .09, .03], ['rev', .08, .08], ['revB', .07, .12], ['land', .07, .09], ['idle', .14, 0]],
  dunkT: [['load', .07, .07], ['cockT', .1, .1], ['dunkT', .06, .04], ['hang', .05, .1], ['hangB', .1, .1], ['hang', .09, .04], ['land', .1, .12], ['idle', .16, 0]], mill: [['load', .07, .04], ['millA', .06, 0], ['millB', .06, 0], ['cock', .06, .05], ['dunk', .06, .04], ['hang', .05, .1], ['hangB', .1, .1], ['hang', .09, .04], ['land', .1, .12], ['idle', .16, 0]],
  oop: [['load', .08, .08], ['oopA', .14, .18], ['cockT', .08, .02], ['dunkT', .06, .04], ['hang', .05, .1], ['hangB', .1, .08], ['land', .1, .12], ['idle', .16, 0]], tip: [['crouch', .08, .05], ['oopA', .1, .07], ['tip', .07, .14], ['land', .08, .08], ['idle', .14, 0]],
  floater: [['plant', .06, .05], ['layupA', .09, .03], ['floatA', .07, .04], ['floatB', .06, .14], ['land', .08, .08], ['idle', .14, 0]], hook: [['gather', .1, .05], ['hookA', .1, .02], ['hookB', .11, .03], ['hookC', .08, .14], ['land', .09, .08], ['idle', .14, 0]],
  fade: [['gather', .12, .05], ['fadeA', .11, 0], ['fadeB', .06, .16], ['land', .14, .1], ['idle', .16, 0]], cross: [['crossR', .12, .03], ['crossM', .1, 0], ['crossL', .1, .06]], crossB: [['crossR', .12, .03], ['crossM', .1, 0], ['crossL', .1, .02], ['crossM', .1, 0], ['crossR', .1, .04]],
  fall: [['slip', .16, .06], ['down', .18, .7], ['crouch', .28, .06], ['defA', .16, 0]], hit: [['hit', .07, .18], ['land', .1, .1], ['idle', .18, 0]], scoop: [['scoop', .1, .04], ['chest', .14, .02]], low: [['reach', .07, .16], ['idle', .18, 0]],
  block: [['crouch', .08, .05], ['block', .1, .06], ['swat', .06, .16], ['land', .08, .09], ['idle', .14, 0]], contest: [['crouch', .07, .03], ['contest', .1, .22], ['land', .08, .06], ['defA', .1, 0]],
  board: [['crouch', .08, .05], ['jumpup', .1, .1], ['grab', .06, .16], ['rip', .09, .16]], steal: [['reach', .08, .16], ['defA', .14, 0]],
  land: [['land', .04, .07], ['idle', .12, 0]], pump: [['pumpA', .1, .1], ['pump', .08, .34], ['idle', .16, 0]], flex: [['flex', .12, .5], ['idle', .18, 0]], woe: [['woe', .16, .6], ['idle', .2, 0]], slap: [['slap', .1, .1], ['defA', .1, 0]], hop: [['crouch', .05, .02], ['cheerB', .06, .12], ['idle', .1, 0]]
};
/* the standing poses breathe: each has another a hair away */
const ALT = { idle: ['idleB', .95], ready: ['readyB', .42], sad: ['sadB', .7], defA: ['defC', .3], hips: ['hips', 1], stand: ['stand', 1], sit: ['sitB', 1.3], din: ['dinB', 1.1], haha: ['hahaB', .22], ears: ['earsB', 1.2], chin: ['chinB', 1.4], edge: ['edgeB', .55], plank: ['plankB', .8], lotus: ['lotusB', 1.5] }, still = n => !/\d$/.test(n) || n.includes('~');
const name = {}; for (const [k, n] of [['walk', 8], ['run', 8], ['sprint', 8], ['amble', 8], ['dash', 8], ['bolt', 8], ['carry', 8], ['carryS', 8], ['slide', 6], ['dr', 8], ['lift', 8]]) name[k] = Array.from({ length: n }, (_, i) => k + i);

class Man {
  constructor(kit, x, d) {
    this.kit = kit; this.x = this.px = this.rx = x; this.d = this.pd = this.rd = d; this.gx = x; this.gd = d; this.v = 130; this.vx = this.vy = 0; this.ox = this.oy = this.ax = this.ay = 0; this.up = this.pup = this.rup = 0; this.f = 4; this.an = Math.PI; const q = ((kit.no || 0) * 37 % 97) / 97; this.ph = q; this.q = q; this.t = q * 3;
    this.look = null; this.square = null; this.act = null; this.hold = 0; this.has = false; this.base = 'idle'; this.slide = false; this.zone = 3; this.moving = false; this.mv = false; this.gait = ''; this.root = 0; this.c = null; this.key = 'idle'; this.from = 'idle'; this.tw = 1; this.p = 'idle'; this.K = 1.7; this.lag = 0; this.F = size(kit).F; this.j = null; this.dust = 0;
  }
  go(x, d, v) { this.gx = x; this.gd = d; if (v) this.v = v; }
  stop() { this.gx = this.x + this.vx * .06; this.gd = this.d + this.vy * .06 / (this.DP * this.K || 200); }
  far() { return Math.hypot(this.gx + this.ax - this.x, (this.gd - this.d) * (this.DP || 150) * this.K + this.ay); }
  /* off the floor: so high, for so long. to: where he comes down. hang: how long he stays up there, holding on */
  leap(h, s, o) { this.j = { h, s, t: 0, hang: 0, ...o }; }
  jump(h, s, pose, after) { this.leap(h, s); this.act = pose; this.after = after || null; }
  play(c, then) { const L = CLIP[c] || c; this.c = { L, i: 0, t: 0, from: this.p, then }; this.act = null; if (PPL.soon) { const l = []; let a = this.p; for (const [b] of L) { for (let t = .3; t < 1; t += .2) { const q = tween(a, b, t); if (!l.includes(q)) l.push(q); } l.push(b); a = b; } PPL.soon(this.kit, l, this.f); } return this; }
  step(h, DP) {
    this.DP = DP; this.px = this.x; this.pd = this.d; this.pup = this.up; this.t += h; const K = DP * this.K, j = this.j; let wx = 0, wy = 0, lim;
    if (j) { const r = Math.max(h, j.s + j.hang - j.t); if (j.x != null) { const up = Math.max(h, j.s * .5 - j.t); const q = j.t < j.s * .5 ? up : r; wx = (j.x - this.x) / q; wy = (j.d - this.d) * K / q; } else { wx = this.vx * .985; wy = this.vy * .985; } lim = 1500; }
    else {
      const ex = this.gx + this.ax - this.x, ey = (this.gd - this.d) * K + this.ay, L = Math.hypot(ex, ey); if (!this.moving) { if (L > this.zone) this.moving = true; } else if (L < .9) this.moving = false;
      if (this.root > 0) this.root -= h; else { if (this.moving) { const q = Math.min(this.v, Math.sqrt(2 * 560 * L)); wx = ex / L * q; wy = ey / L * q; } wx += this.ox; wy += this.oy; }
      lim = wx * this.vx + wy * this.vy < this.vx * this.vx + this.vy * this.vy ? 1150 : 820;
    }
    /* he does not walk through a man he is up against: what is left of his step goes round him */
    if (this.wall && !j) for (const [nx, ny, s] of this.wall) { const v = wx * nx + wy * ny; if (v > 0) { wx -= nx * v * s; wy -= ny * v * s; } }
    const dx = wx - this.vx, dy = wy - this.vy, l = Math.hypot(dx, dy), m = Math.min(1, lim * h / (l || 1)); this.vx += dx * m; this.vy += dy * m; if (!j && !this.moving && Math.abs(this.vx) + Math.abs(this.vy) < 1.5) this.vx = this.vy = 0;
    this.x += (this.vx + (this.ex || 0)) * h; this.d += (this.vy + (this.ey || 0)) * h / K; const sp = Math.hypot(this.vx, this.vy); this.sp = sp; this.mv = sp > 9;
    if (j) { j.t += h; const e = j.t < j.s / 2 ? j.t : j.t < j.s / 2 + j.hang ? j.s / 2 : j.t - j.hang, p = e / j.s; if (p >= 1) { this.up = 0; this.j = null; this.dust = 1; this.gx = this.x; this.gd = this.d; if (this.act) { this.act = this.after; this.after = null; } if (j.land) j.land(); } else this.up = 4 * j.h * p * (1 - p); }
    if (this.hold > 0 && (this.hold -= h) <= 0) this.act = null;
    /* he turns, he does not flip: a direction with a speed of its own, and a dead band between the eight he is drawn in */
    let tx = 0, ty = 0; if (this.square) { tx = this.square[0] - this.x; ty = (this.square[1] - this.d) * DP; } else if (sp > 44 && !this.slide && !this.back) { tx = this.vx; ty = this.vy / this.K; } else if (this.look) { tx = this.look[0] - this.x; ty = (this.look[1] - this.d) * DP; }
    if (Math.abs(tx) + Math.abs(ty) > 4) { const e = wrap(Math.atan2(tx, -ty * 1.5) - this.an); this.an = wrap(this.an + clamp(e * 13 * h, -12 * h, 12 * h)); } if (Math.abs(wrap(this.an - this.f * Math.PI / 4)) > .56) this.f = ((Math.round(this.an / (Math.PI / 4)) % 8) + 8) % 8;
    this.body(h, sp, DP);
  }
  /* the picture of him for this tick */
  body(h, sp, DP) {
    const g0 = this.gait; let g = ''; if (!this.j && !this.c && !this.act) { if (sp > (g0 ? 7 : 11)) g = this.slide && sp < 165 ? 'slide' : sp < (g0 === 'walk' ? 72 : 58) ? 'walk' : sp < (g0 === 'sprint' ? 172 : 196) ? 'run' : 'sprint'; }
    const ds = Math.hypot(this.x - this.px, (this.d - this.pd) * DP * 1.9); if (g && !g0 && !this.has) this.ph = .05; this.gait = g;
    if (this.c) { const c = this.c, L = c.L; c.t += h; let s = L[c.i]; while (s && c.t >= s[1] + s[2]) { c.t -= s[1] + s[2]; c.from = s[0]; s = L[++c.i]; } if (s) { this.p = tween(c.from, s[0], c.t / (s[1] || .001)); this.key = s[0]; this.tw = 1; return; } this.key = this.from = L[L.length - 1][0]; this.p = this.key; const f = c.then; this.c = null; if (f) f(this); if (this.c) return; }
    if (g) { if (g === 'slide') { const side = this.vx * Math.cos(this.an) + this.vy / this.K * Math.sin(this.an); this.ph += Math.min(ds / (STRIDE.slide * this.F), 4.4 * h) * (side < 0 ? -1 : 1); } else this.ph += ds / (STRIDE[g] * this.F) * (this.back ? -1 : 1); const n = this.lifts && g === 'walk' ? 'lift' : this.has === 1 ? { walk: 'amble', run: 'dash', sprint: 'bolt', slide: 'dash' }[g] : this.has && g !== 'walk' && g !== 'slide' ? g === 'run' ? 'carry' : 'carryS' : g, l = name[n], q = this.ph - Math.floor(this.ph); this.p = l[Math.min(l.length - 1, Math.floor(q * l.length))]; this.key = this.p; this.tw = 1; return; }
    if (this.has === 1 && !this.act) { this.ph += 1.9 * h; const q = this.ph - Math.floor(this.ph); this.p = this.key = name.dr[Math.floor(q * 8)]; this.tw = 1; return; }
    /* standing: a pose, and the same one breathing */
    let b = this.act || (this.has ? 'chest' : this.slide ? 'defA' : this.base); if (b === 'clap') b = Math.floor(this.t * 5.4 + this.q) & 1 ? 'clapA' : 'clapB'; else if (b === 'cheer') { const q = (this.t * 1.9 + this.q) % 1, k = ease(MOTION.calm ? 0 : 1); b = q < .34 ? 'cheerA' : 'cheerB'; if (!this.j) { this.up = q > .34 && k ? Math.sin((q - .34) / .66 * Math.PI) * 6 : 0; this.hopping = 1; } } else if (ALT[b]) b = Math.floor(this.t / ALT[b][1] + this.q * 2) & 1 ? ALT[b][0] : b;
    if (this.hopping && b[0] !== 'c' && !this.j) { this.hopping = 0; this.up = 0; }
    if (b !== this.key) { this.from = this.p; this.key = b; this.tw = 0; this.ts = /^c(lap|heer)/.test(b) ? .1 : ALT[b] && ALT[b][0] === this.from || b.endsWith('B') || b === 'defC' ? .16 : .14; } if (this.tw < 1) this.tw = Math.min(1, this.tw + h / (this.act && this.slow || this.ts)); this.p = tween(this.from, this.key, this.tw);
  }
  pose() { return this.p; }
  view(a) { this.rx = this.px + (this.x - this.px) * a; this.rd = this.pd + (this.d - this.pd) * a; this.rup = this.pup + (this.up - this.pup) * a; }
}
/* the picture part way from one pose to another. Out of a stride there is only one in between, or every stride would need three */
function tween(a, b, t) { if (t >= 1 || a === b) return b; if (a.includes('~')) a = a.split('~')[1]; if (a === b) return b; const e = ease(t); if (!still(a)) return e < .7 ? mid(a, b, 2) : b; const k = Math.round(e * 4); return k <= 0 ? a : k >= 4 ? b : mid(a, b, k); }

/* ELBOW ROOM. Each looks half a second ahead and leans off the line before he is in someone's way; nobody is shoved from one place to another */
function room(men, h, DP) {
  const n = men.length; for (let i = 0; i < n; i++) men[i].ox = men[i].oy = 0;
  /* first the marks they are heading for: two men are never sent to the same few feet of floor */
  for (let i = 0; i < n; i++) { const a = men[i]; let sx = 0, sy = 0; if (!a.heavy && !a.j) for (let k = 0; k < n; k++) { if (k === i) continue; const b = men[k], st = b.moving && !b.heavy, bx = st ? b.gx + b.ax * .5 : b.x, bd = st ? b.gd : b.d; let px = a.gx - bx, py = (a.gd - bd) * DP * 2.4; const d = Math.hypot(px, py); if (d >= 32) continue; if (d < 2) { px = 0; py = i < k ? 1 : -1; } const w = (32 - d) / (d < 2 ? 1 : d) * (st ? .6 : 1); sx += px * w; sy += py * w; } a.ax += (clamp(sx, -30, 30) - a.ax) * .1; a.ay += (clamp(sy, -34, 34) - a.ay) * .1; }
  for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) {
    const a = men[i], b = men[k]; if (a.j && a.up > 8 && b.j && b.up > 8) continue; const px = b.x - a.x, py = (b.d - a.d) * DP * 2.1, d2 = px * px + py * py; if (d2 > 9000) continue;
    const d = Math.sqrt(d2) || .01, vx = b.vx - a.vx, vy = (b.vy - a.vy) * 1.2, vv = vx * vx + vy * vy; let fx = 0, fy = 0;
    if (vv > 300) { const t = clamp(-(px * vx + py * vy) / vv, 0, .55), cx = px + vx * t, cy = py + vy * t, c = Math.hypot(cx, cy), R = 33; if (t > 0 && c < R) { let nx = cx / (c || 1), ny = cy / (c || 1); if (c < 5) { const l = Math.sqrt(vv), s = (i + k) & 1 ? 1 : -1; nx = -vy / l * s; ny = vx / l * s; } const w = (R - c) / R * (1 - t / .8) * 210; fx += nx * w; fy += ny * w; } }
    if (d < 29) { const w = Math.min(190, (29 - d) * 15); fx += px / d * w; fy += (Math.abs(py) < .5 ? (i & 1 ? .5 : -.5) : py / d) * w; }
    if (!fx && !fy) continue; const ha = a.heavy || (a.root > 0 || a.j ? 6 : 1), hb = b.heavy || (b.root > 0 || b.j ? 6 : 1), s = 1 / (ha + hb) * 1.6; a.ox -= fx * hb * s; a.oy -= fy * hb * s * .8; b.ox += fx * ha * s; b.oy += fy * ha * s * .8;
  }
  for (let i = 0; i < n; i++) { const m = men[i], l = Math.hypot(m.ox, m.oy), c = 190; if (l > c) { m.ox *= c / l; m.oy *= c / l; } }
}

/* A BODY TAKES UP ROOM. room() leans two men away from each other before they meet. If they are up against each other all the same (SPOT_ apart or less, as the picture shows it), neither can go on
   through the other, and they are eased apart: a push that grows and dies away, never a jump. The one who is planted moves least. Two who belong together (with_) are let be */
const SPOT_ = 26, SQ = 22 / 9; function apart(men, h, DP) {
  const n = men.length; for (const m of men) { m.wall = null; m.wx_ = m.wy_ = 0; }
  for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) { const a = men[i], b = men[k]; if (a.with_ === b || b.with_ === a || Math.abs(a.up - b.up) > 34) continue; const px = b.x - a.x, py = (b.d - a.d) * DP * SQ; if (Math.abs(px) > SPOT_ || Math.abs(py) > SPOT_) continue; const d = Math.hypot(px, py); if (d >= SPOT_) continue;
    const nx = d < .5 ? 0 : px / d, ny = d < .5 ? i & 1 ? 1 : -1 : py / d, q = (SPOT_ - d) / SPOT_, s = Math.min(1, q * 3.4), wa = a.j ? 0 : 1 / (a.heavy || (a.root > 0 ? 3 : 1)), wb = b.j ? 0 : 1 / (b.heavy || (b.root > 0 ? 3 : 1)), w = wa + wb || 1, v = Math.max(0, q - .07) * 250; if (wa) { (a.wall || (a.wall = [])).push([nx, ny, s]); a.wx_ -= nx * v * wa / w; a.wy_ -= ny * v * wa / w; } if (wb) { (b.wall || (b.wall = [])).push([-nx, -ny, s]); b.wx_ += nx * v * wb / w; b.wy_ += ny * v * wb / w; } }
  for (const m of men) { const e = 780 * h, dx = m.wx_ - (m.ex || 0), dy = m.wy_ - (m.ey || 0), l = Math.hypot(dx, dy), k = l > e ? e / l : 1; m.ex = (m.ex || 0) + dx * k; m.ey = (m.ey || 0) + dy * k; }
}

/* THE BALL. In a man's hands, under his hand, in the air, or loose. h: how high its middle is. It is never put anywhere: it goes */
class Ball {
  constructor(x, d, h, env) { this.x = this.px = x; this.d = this.pd = d; this.h = this.ph = h; this.man = null; this.fl = null; this.vx = this.vd = this.vh = 0; this.sp = 0; this.spin = 0; this.o = [0, 0, 0]; this.k = 1; this.env = env; this.net = 0; this.shot = this.out = null; this.behind = false; this.dr = 0; this.dead = false; }
  give(m) { if (this.man && this.man !== m) this.man.has = false; this.fl = null; this.net = 0; this.shot = this.out = null; this.man = m; if (!m) return; const s = this.env.sc(m.d); this.o[0] = (this.x - m.x) * s; this.o[1] = (this.d - m.d) * this.env.DP; this.o[2] = this.h - m.up; this.k = .16; this.dr = 0; if (!m.has) m.has = 'hold'; }
  drop() { if (this.man) this.man.has = false; this.man = null; }
  free(vx, vd, vh) { this.drop(); this.fl = null; this.net = 0; this.shot = this.out = null; this.vx = vx; this.vd = vd; this.vh = vh; this.spin = vx > 0 ? 9 : -9; }
  /* a true throw: straight over the floor, a parabola above it. to: [x, d, h] or a man */
  fly(to, T, arc, then, spin) { this.drop(); this.fl = { x: this.x, d: this.d, h: this.h, to, T, arc, t: 0, then }; this.spin = spin == null ? -11 : spin; }
  /* so high over the line between, falling as fast as anything else here falls */
  lob(to, arc, then, spin) { this.fly(to, Math.sqrt(8 * arc / GRAV), arc, then, spin); }
  /* into a hoop (hoop.js), with the speed it came with. The strings slow it, hold it to the middle and let it out at the bottom. hard: it was thrown down */
  sink(hoop, hard) { this.drop(); this.fl = null; this.net = hoop; this.hard = hard ? 235 : 118; this.ox = this.vx * hoop.sc / 60; if (hard) this.vh = -250; this.spin = -4; }
  step(h) { this.px = this.x; this.pd = this.d; this.ph = this.h; this.go(h); }
  go(h) {
    this.sp += this.spin * h; const E = this.env, m = this.man;
    if (m) {
      const s = E.sc(m.d), dr = m.has === 1, q = hand(m.kit, m.p, m.f, dr ? 'd' : 'a'), k = this.k = Math.min(dr ? .4 : .31, this.k + h * 2.4); this.behind = q[3]; this.spin = dr ? m.vx > 0 ? 7 : m.vx < 0 ? -7 : 5 : 0; this.o[0] += (q[0] - this.o[0]) * k * (dr ? .5 : 1); this.o[1] += (q[1] * SE - this.o[1]) * k * (dr ? .5 : 1);
      let up = q[2] * CE; if (dr) { this.dr = Math.min(1, this.dr + h * 7); const p = m.ph - Math.floor(m.ph), a = p > .5 ? 1 - p : p, top = Math.max(16, hand(m.kit, 'dr0', m.f, 'd')[2] * CE), lo = top - 6.6; if (a < .2) up = lo + (top - lo) * Math.pow(Math.cos(a / .2 * Math.PI / 2), .8); else { const u = (.5 - a) / .3; up = 4 + (lo - 4) * (1.4 * u - .4 * u * u); if (u < .08 && !this.hit) { this.hit = 1; E.on && E.on('bounce', this, 1); } else if (u > .3) this.hit = 0; } this.o[2] += (up - this.o[2]) * (this.dr < 1 ? .3 + .7 * this.dr : 1); } else { this.dr = 0; this.o[2] += (up - this.o[2]) * k; }
      this.x = m.x + this.o[0] / s; this.d = m.d + this.o[1] / E.DP; this.h = this.o[2] + m.up; return;
    }
    const f = this.fl; if (f) { f.t += h; const q = Math.min(1, f.t / f.T), z = f.to, M = z instanceof Man; let tx, td, th; if (M) { const p = hand(z.kit, z.mv ? 'chest' : 'catch', z.f, 'a'); const o = f.s || (f.s = [p[0], p[1] * SE, p[2] * CE]); /* his hands turn when he does: the throw follows them, a little at a time */ o[0] += (p[0] - o[0]) * .16; o[1] += (p[1] * SE - o[1]) * .16; o[2] += (p[2] * CE - o[2]) * .16; tx = z.x + o[0] / E.sc(z.d); td = z.d + o[1] / E.DP; th = o[2] + z.up; } else { tx = z[0]; td = z[1]; th = z[2]; } this.x = f.x + (tx - f.x) * q; this.d = f.d + (td - f.d) * q; this.h = f.h + (th - f.h) * q + 4 * f.arc * q * (1 - q); if (q >= 1) { /* what comes next starts with the speed it has now, in this same step, so a path never waits or jumps where one part of it ends */ const left = f.t - f.T; this.fl = null; if (M) { this.give(z); this.vx = this.vd = this.vh = 0; } else { this.vx = (tx - f.x) / f.T; this.vd = (td - f.d) / f.T; this.vh = (th - f.h - 4 * f.arc) / f.T; } const g = f.then; if (g) g(); if (!M && left > 1e-6 && !this.man) this.go(left); } return; }
    if (this.net) { const n = this.net, w = 27; this.vh += (-this.hard - this.vh) * (1 - Math.exp(-13 * h)); this.vx += (-w * w * (this.x - n.x) - 2 * w * this.vx) * h; this.vd += (-w * w * (this.d - n.d) - 2 * w * this.vd) * h; this.x += this.vx * h; this.d += this.vd * h; this.h += this.vh * h; if (this.h < n.top - HOOP.LEN - 3) { this.net = 0; this.shot = null; n.spit(this); } return; }
    /* loose: it falls, bounces lower each time, rolls and stops */
    this.vh -= GRAV * h; this.x += this.vx * h; this.d += this.vd * h; this.h += this.vh * h; if (this.h < 4) { this.h = 4; if (this.vh < -34) { E.on && E.on('bounce', this, Math.min(1, -this.vh / 160)); this.vh *= -.66; this.vx *= .86; this.vd *= .86; /* a ball that came through a net goes somewhere when it lands */ if (this.out) { [this.vx, this.vd] = this.out; this.out = null; } } else { this.vh = 0; const e = Math.exp(-1.1 * h); this.vx *= e; this.vd *= e; this.spin = this.vx / 5; } }
  }
  view(a) { this.rx = this.px + (this.x - this.px) * a; this.rd = this.pd + (this.d - this.pd) * a; this.rh = this.ph + (this.h - this.ph) * a; this.turn = Math.floor(this.sp / TAU * 8); }
}
/* A SCRIPT is told as it happens: yield a number to wait so long, or a question to wait until it is so (at most `most` seconds) */
class Script { constructor(g) { this.g = g; this.w = 0; this.q = null; this.over = false; } step(h) { if (this.over) return; if (this.q) { this.left -= h; if (!this.q() && this.left > 0) return; this.q = null; } else if (this.w > 0 && (this.w -= h) > 1e-6) return; const r = this.g.next(); if (r.done) { this.over = true; return; } const v = r.value; if (typeof v === 'number') this.w = v; else if (Array.isArray(v)) { this.q = v[0]; this.left = v[1]; } else { this.q = v; this.left = 2.4; } } }
/* a number on a board that counts up to where it is going */
function tick(el, to) { const a = +el.textContent || 0; if (to - a < 2 || to - a > 9 || MOTION.calm) { el.textContent = to; } else { el.textContent = a + 1; let n = a + 1; const f = () => { if (!el.isConnected || +el.textContent !== n) return; el.textContent = ++n; if (n < to) setTimeout(f, 95); }; setTimeout(f, 95); } if (to !== a) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); } }
window.MOTION = { H, GRAV, clock, Glide, Man, Ball, Script, CLIP, room, apart, tween, tick, ease, out, clamp, wrap, get calm() { return !!(mq && mq.matches); } };
})();
