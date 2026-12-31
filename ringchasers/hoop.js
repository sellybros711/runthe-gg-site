/* RUN THE RAFTERS: THE HOOP. The iron, the net, and how a ball gets through them or does not. Every floor with a hoop on it uses this one (court.js draws it, plays.js and night.js shoot at it).
   SIZES are the ball's own: it is 8.4 pixels wide, a real rim is 1.9 of them across inside, and the glass, the box on it and the net follow from the rim the way they do on a real one.
   A place near the hoop is said in pixels from the middle of the rim: x across, y down the picture (what is nearer to us is lower), h up. */
(function () {
const { GRAV, clamp } = MOTION, BR = 4.2, OPEN = 1.9, PIPE = 1.4, R = BR * OPEN + PIPE / 2, FLAT = .48, LEN = 15, BOARD = 14, ROWS = 4, LOOPS = 9, DROP = 112, TAU = Math.PI * 2;
/* the glass is six feet by three and a half to a rim of a foot and a half, the box on it two feet by a foot and a half. BOARD: how far the glass is from the middle of the rim */
const GLASS = { w: 64, h: 38, bw: 21, bh: 16, low: 5 };
/* HOW THE NET SWINGS: up and down, side to side, and how wide. [how fast, how soon it is still]. IRON: the same for the rim */
const UP = [27, .17], SWAY = [15, .15], WIDE_ = [44, .3], IRON = [46, .11], spring = (x, v, to, [w, z], h) => { v += (-w * w * (x - to) - 2 * z * w * v) * h; return [x + v * h, v]; };
const restW = q => R - .4 + (5.5 - R) * Math.pow(q, .8), COL = { iron: '#ff7a2b', ironB: '#c04a18', under: '#a8481c', net: '#fffdf4', netB: '#cfc6b8' };

class Hoop {
  /* X, Y: the middle of the rim in the picture. x, d, top: the same on the floor. side: which way the glass is, 1 right, -1 left, 0 behind it. sc: how wide a unit of the floor is there, DP: how deep */
  constructor(o) { Object.assign(this, o); this.r = Array.from({ length: ROWS + 1 }, (_, j) => ({ x: 0, y: 0, w: restW(j / ROWS), vx: 0, vy: 0, vw: 0, px: 0, py: 0, pw: restW(j / ROWS) })); this.dip = this.vd = this.pd = 0; this.jar = this.vj = this.pj = 0; this.load = 0; this.still = true; this.fx = () => {}; }
  /* a place by the rim, on the floor's own terms */
  at(x, y, h) { return [this.x + x / this.sc, this.d + y / this.DP, this.top + h]; }
  /* where a ball is, by the rim */
  of(b) { return [(b.x - this.x) * this.sc, (b.d - this.d) * this.DP, b.h - this.top]; }
  /* over the hole, or in the net: such a ball is drawn behind the front of the rim and in front of the back of it */
  holds(b, rd, rh, rx) { const x = (rx - this.x) * this.sc, y = (rd - this.d) * this.DP / FLAT, h = rh - this.top; return !b.man && h > -LEN - 6 && (!!b.net && b.net === this || x * x + y * y < R * R); }
  /* on our side of the glass, by the rim */
  fore(rd, rx) { const x = (rx - this.x) * this.sc, y = (rd - this.d) * this.DP; return Math.abs(x) < BOARD + 2 && y > -BOARD && y < R * FLAT; }

  /* ---------- THE SHOT. kind: swish, bank, rattle, short (the front of the iron), long (the back of it), out (one side, then the other), glass (off the board and the iron), slam.
     arc: how high it is thrown, and higher if it would not clear the iron. done: it is through, or on its way off, told in the very step it happens. Gives how long that will be */
  shoot(b, kind, arc, done) {
    const [x0, y0] = this.of(b), l = Math.hypot(x0, y0 / FLAT) || 1, ux = x0 / l, uy = y0 / FLAT / l, rim = (k, c, h) => this.at(ux * c * k, uy * c * k * FLAT, h), legs = [], fall = h => Math.sqrt(2 * h / GRAV), add = (to, T, what) => legs.push({ to, T, what });
    /* where on the glass: a little to the side he shoots from */
    const g = BOARD - BR, glass = h => this.side ? this.at(this.side * g, clamp(y0 * g / (Math.abs(x0) + 2 * g), -6, 6), h) : this.at(clamp(x0 * g / (Math.abs(y0) / FLAT + 2 * g), -7, 7), -g * FLAT, h), mid = this.at(0, 0, 0), thru = kind === 'swish' || kind === 'bank' || kind === 'rattle' || kind === 'slam';
    /* on top of the iron, or against the inside of it: the ball's edge meets the pipe */
    const top = BR + PIPE / 2, IN = 2.9, inn = Math.sqrt(top * top - IN * IN);
    if (kind === 'slam') { add(this.at(0, 0, 4.5), .085, ''); add(mid, .02, 'slam'); }
    else if (kind === 'bank') { add(glass(13), 0, 'glass'); add(mid, fall(13), 'in'); }
    else if (kind === 'rattle') { add(rim(-1, R - IN, inn), 0, 'iron'); add(rim(1, R - IN, inn), Math.sqrt(8 * 3.4 / GRAV), 'iron'); add(mid, .1, 'in'); }
    else if (kind === 'short') add(rim(1, R + 1.6, Math.sqrt(top * top - 2.56)), 0, 'off'); else if (kind === 'long') add(rim(-1, R, top), 0, 'off');
    else if (kind === 'out') { add(rim(-1, R, top), 0, 'iron'); add(rim(1, R, top), Math.sqrt(8 * 5 / GRAV), 'off'); }
    else if (kind === 'glass') { add(glass(16), 0, 'glass'); add(this.side ? this.at(-this.side * R, 0, top) : this.at(-ux * R, R * FLAT * .8, top), fall(16 - top), 'off'); }
    else add(mid, 0, 'in');
    let all = 0; const go = i => { const q = legs[i], a = q.T ? GRAV * q.T * q.T / 8 : this.clear(b, q.to, arc, q.what === 'glass' ? 24 : DROP), T = q.T || Math.sqrt(8 * a / GRAV); b.fly(q.to, T, a, () => { this.meet(b, q.what, ux, uy); if (legs[i + 1]) go(i + 1); else { if (!thru) b.vx = b.vd = b.vh = 0; if (done) done(); } }, i ? 4 : -11); return T; };
    b.shot = { hoop: this, kind, thru }; all = go(0); for (const q of legs.slice(1)) all += q.T; return all;
  }
  /* so high that nothing of the ball is ever in the iron on the way, and that it is seen to come down on the rim, also when it comes from our side of it: up the floor is up the picture too, so a flat shot would climb to the rim from under it */
  clear(b, to, arc, most) { const p = this.of(b), drop = Math.min(most, 40 + Math.abs(p[1])), q = [(to[0] - this.x) * this.sc, (to[1] - this.d) * this.DP, to[2] - this.top], need = BR + PIPE / 2 + .3; for (let a = arc; a < 90; a += 1) { let ok = Math.sqrt(2 * GRAV * a) - (p[1] - q[1]) / Math.sqrt(8 * a / GRAV) >= drop; for (let i = 3; i < 28 && ok; i++) { const u = i / 30, x = p[0] + (q[0] - p[0]) * u, y = (p[1] + (q[1] - p[1]) * u) / FLAT, h = p[2] + (q[2] - p[2]) * u + 4 * a * u * (1 - u), e = Math.hypot(x, y) - R; if (Math.abs(e) < need && h < Math.sqrt(need * need - e * e)) ok = false; } if (ok) return a; } return 90; }
  /* it touches something */
  meet(b, what, ux, uy) {
    const f = Math.min(1.6, Math.abs(b.vh) / 150), r = this.r, tug = (y, x) => { for (let j = 1; j <= ROWS; j++) { const q = j / ROWS; r[j].vy += y * q; r[j].vx += x * q; } }; this.still = false;
    if (what === 'in' || what === 'slam') { b.sink(this, what === 'slam'); if (what === 'slam') { this.vd += 170; this.load = .24; this.vj += 60; tug(150, (this.side ? -this.side : ux > 0 ? 1 : -1) * 105); } this.fx(what === 'slam' ? 'slam' : 'swish'); }
    else if (what === 'glass') { this.vj += 34 + 20 * f; this.vd += 14; tug(14, 9 * (ux > 0 ? 1 : -1)); this.fx('bounce'); }
    else { /* the iron gives where it is hit, and the net shivers under it */ this.vd += (what === 'off' ? 48 : 66) * (.5 + f / 2); this.vj += 16; tug(-26 - 16 * f, (ux > 0 ? -1 : 1) * (what === 'off' ? 24 : 34)); this.fx('rim'); }
  }
  /* it has left the net: the strings let go, and up they come */
  spit(b) { const v = Math.min(260, -b.vh), r = this.r; for (let j = 1; j <= ROWS; j++) { const q = j / ROWS; r[j].vy -= v * .42 * q * q; r[j].vx += clamp(b.ox || 0, -1, 1) * v * .2 * q; } }

  /* one tick, after the balls have had theirs */
  step(h, balls) {
    const r = this.r; for (const q of r) { q.px = q.x; q.py = q.y; q.pw = q.w; } this.pd = this.dip; this.pj = this.jar; if (MOTION.calm) { if (!this.still) this.rest(); return; }
    const l = balls.filter(b => b.net === this); if (this.still && !l.length) return; this.still = false; this.load = Math.max(0, this.load - h); let e = 0;
    [this.dip, this.vd] = spring(this.dip, this.vd, this.load ? 3.4 : 0, this.load ? [46, .5] : IRON, h); [this.jar, this.vj] = spring(this.jar, this.vj, 0, [58, .12], h);
    for (let j = 1; j <= ROWS; j++) { const p = r[j], q = j / ROWS, y0 = LEN * q; let to = 0, need = 0, bx = 0;
      for (const b of l) { const o = this.of(b), by = -o[2] + o[1], dy = by - y0 - p.y; if (by > -2 && dy < 4) to = Math.max(to, Math.min(6.5, -b.vh * .034) * q); if (Math.abs(dy) < BR + .7) { need = Math.sqrt((BR + .7) ** 2 - dy * dy) + .4; bx = o[0]; } }
      [p.y, p.vy] = spring(p.y, p.vy, to, to ? [UP[0] * 1.5, .6] : [UP[0] * (1.12 - .24 * q), UP[1]], h); [p.x, p.vx] = spring(p.x, p.vx, 0, SWAY, h); [p.w, p.vw] = spring(p.w, p.vw, restW(q) + Math.max(0, -p.y) * .5 * q, WIDE_, h);
      p.y = clamp(p.y, -9 * q, 9 * q); p.x = clamp(p.x, -8 * q, 8 * q); if (need > p.w) { p.w = need; p.vw = 0; } if (need) { const room = p.w - need, off = bx - p.x; if (Math.abs(off) > room) { const m = off - Math.sign(off) * room; p.x += m; p.vx += m * 7; } }
      e = Math.max(e, Math.abs(p.x) + Math.abs(p.y) + (Math.abs(p.vx) + Math.abs(p.vy)) / 20, Math.abs(p.w - restW(q)) * 2); }
    if (!l.length && e < .24 && Math.abs(this.dip) + Math.abs(this.vd) / 40 + Math.abs(this.jar) + Math.abs(this.vj) / 40 < .2) this.rest();
  }
  rest() { this.r.forEach((q, j) => { q.x = q.y = q.vx = q.vy = q.vw = q.px = q.py = 0; q.w = q.pw = restW(j / ROWS); }); this.dip = this.vd = this.pd = this.jar = this.vj = this.pj = this.load = 0; this.still = true; }

  /* ---------- DRAWING, in two halves: what is behind a ball in it, and what is in front. Hanging still it is a picture made once for each half */
  shape(a) { const m = (p, q) => p + (q - p) * a; this.S = this.r.map(q => [m(q.px, q.x), m(q.py, q.y), m(q.pw, q.w)]); this.D = m(this.pd, this.dip); return m(this.pj, this.jar); }
  /* how far the iron is bent at a place on it: most at the end away from the glass */
  bend(z) { return this.D * (this.side ? (1 - this.side * Math.cos(z)) / 2 : (1.3 + Math.sin(z)) / 2.3); }
  knot(j, z, s) { const q = j / ROWS, p = this.S[j]; return [this.cx + p[0] + p[2] * Math.cos(z), this.cy + LEN * q + p[1] + p[2] * FLAT * Math.sin(z) + this.bend(z) * (1 - q) + this.D * .5 * q]; }
  strings(g, n, front) { g.fillStyle = front ? COL.net : COL.netB; const w = n > 2 ? Math.round(n * .7) / n : 1, sn = v => Math.round(v * n) / n, dot = (a, b) => { /* a string in as few upright strokes as its lean asks for */ const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(1, Math.round(Math.abs(dx) / w)); for (let i = 0; i < k; i++) { const y = sn(a[1] + dy * i / k), z = sn(a[1] + dy * (i + 1) / k); g.fillRect(sn(a[0] + dx * (i + .5) / k - w / 2), Math.min(y, z), w, Math.max(w, Math.abs(z - y))); } };
    const ang = (j, i) => (i + (j & 1) / 2) / LOOPS * TAU + .17, mine = z => (Math.sin(z) >= 0) === front; for (let j = 0; j < ROWS; j++) for (let i = 0; i < LOOPS; i++) for (const s of [0, 1]) { const z = ang(j, i), y = ang(j + 1, i + (j & 1 ? s : s - 1)); if (mine((z + y) / 2)) dot(this.knot(j, z), this.knot(j + 1, y)); } }
  iron(g, n, front) { const w = Math.max(1, Math.round(PIPE * n) / n), N = 24, at = []; for (let k = 0; k <= N; k++) { const z = k / N * Math.PI + (front ? 0 : Math.PI); at.push(Math.round((this.cx + Math.cos(z) * R - w / 2) * n) / n, Math.round((this.cy + Math.sin(z) * R * FLAT + this.bend(z) - w / 2) * n) / n); } const run = up => { /* the same height next to it is one stroke */ for (let i = 0; i < at.length;) { let e = i, a = at[i], z = at[i]; while (e + 2 < at.length && at[e + 3] === at[i + 1] && Math.abs(at[e + 2] - at[e]) <= w) { e += 2; a = Math.min(a, at[e]); z = Math.max(z, at[e]); } g.fillRect(a, at[i + 1] + up, z - a + w, w); i = e + 2; } }; if (front) { g.fillStyle = COL.under; run(1 / n); } g.fillStyle = front ? COL.iron : COL.ironB; run(0); }
  half(g, front) { const n = g.fine || 1; if (this.still) { if (!this.pic || this.n !== n) { this.n = n; this.pic = [0, 1].map(f => { const k = PPL.cv(28 * n, 30 * n), q = k.getContext('2d'), cx = this.cx, cy = this.cy; q.scale(n, n); this.cx = 14; this.cy = 8; this.strings(q, n, !!f); this.iron(q, n, !!f); this.cx = cx; this.cy = cy; return k; }); } g.drawImage(this.pic[front ? 1 : 0], this.cx - 14, this.cy - 8, 28, 30); return; } if (front) { this.strings(g, n, true); this.iron(g, n, true); } else { this.iron(g, n, false); this.strings(g, n, false); } }
}
window.HOOP = { Hoop, BR, R, PIPE, OPEN, FLAT, LEN, BOARD, GLASS, COL };
})();
