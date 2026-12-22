/* Run The Pub: the prop maker's bench. The shapes furniture is made of, all going into the room's shared meshes.
 *
 * The owner, 2026-12-22: "We need alot more detail and refined furniture and decorations". A piece used to be a few
 * plain boxes. Here are the parts a real one has: a box with its edges eased, a turned profile, a bent tube, a sawn
 * shape, a picture frame, and a painted face cut from one sheet of pixel art (`art.js`). Everything lands in a batch
 * with one material, so a carved chair costs the same draw calls as a crate: none of its own.
 *
 * TWO WAYS TO PLACE THINGS. The old way (`box`, `cyl`, `rbox`) takes the sim's metres, for what is part of the
 * building. The new way is for a thing that stands or hangs on its own: `go(x, y, turn)` puts you at its middle, and
 * from there x runs right, y runs up and z comes out of its front, in the world's own scale. Drawing only. */
import * as THREE from '/assets/vendor/three-0.180.0/three.module.min.js';
import { ART } from './art.js?v=2';

/* THE WORLD'S SCALE (the owner, 2026-12-08: "make the scale of everything smaller so we can fit more into the scene and
   also space it out more", then "make people smaller and make sure everything is scaled properly"). The room keeps its
   floor plan, and everything standing in it is K of its old size: people, furniture, the bar's height, the walls. The
   renderer draws the whole world inside one group scaled by K, and W and Zof place things in that group so a spot on
   the floor stays where the sim has it. So a height or a mesh's own size is scaled for free. A length along the floor
   that passes through W and Zof is NOT scaled: that is right for the bar and the walls, and a thing that stands on its
   own (a table, a chair, a door) is drawn around a pivot (`Batch.at`, `Prop.go`) so it shrinks toward its own middle. */
export const K = 0.8;
export const W = (x) => (x - 4) / K, Zof = (y) => (7 - y) / K;
const TAU = Math.PI * 2;

/* ---------------------------------------------------------------- a vertex coloured batch of plain boxes */
export class Batch {
  constructor() { this.p = []; this.c = []; this.k = new THREE.Color(); this.pv = null; this.tg = []; this.cur = null; }
  /* what follows belongs to one piece of the pub (`CONFIG.upgrade.pieces`); no argument ends it. `part` keeps only
     the triangles a test passes, so the room can be built without one piece, or one piece built alone. */
  tag(t) { this.cur = t || null; return this; }
  /* draw what follows around this spot on the floor, at the world's scale; no arguments ends it */
  at(x, y) { this.pv = x == null ? null : [x, y]; return this; }
  px(x) { return this.pv ? this.pv[0] + (x - this.pv[0]) * K : x; }
  py(y) { return this.pv ? this.pv[1] + (y - this.pv[1]) * K : y; }
  quad(a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  tri(a, b, c, col) { this.tg.push(this.cur); this.p.push(...a, ...b, ...c); this.k.set(col); for (let i = 0; i < 3; i++) this.c.push(this.k.r, this.k.g, this.k.b); }
  /* a box from x0..x1 and y0..y1 (sim), height h0..h1 */
  box(x0, x1, y0, y1, h0, h1, col, top) {
    const X0 = W(this.px(x0)), X1 = W(this.px(x1)), Z0 = Zof(this.py(y0)), Z1 = Zof(this.py(y1));
    this.quad([X0, h1, Z0], [X1, h1, Z0], [X1, h1, Z1], [X0, h1, Z1], top == null ? col : top);
    this.quad([X0, h0, Z0], [X1, h0, Z0], [X1, h1, Z0], [X0, h1, Z0], col);
    this.quad([X1, h0, Z1], [X0, h0, Z1], [X0, h1, Z1], [X1, h1, Z1], col);
    this.quad([X0, h0, Z1], [X0, h0, Z0], [X0, h1, Z0], [X0, h1, Z1], col);
    this.quad([X1, h0, Z0], [X1, h0, Z1], [X1, h1, Z1], [X1, h1, Z0], col);
  }
  cyl(x, y, r, h0, h1, col, n = 10, top) {
    const X = W(this.px(x)), Z = Zof(this.py(y));
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, b = (i + 1) / n * TAU;
      const pa = [X + Math.cos(a) * r, Z + Math.sin(a) * r], pb = [X + Math.cos(b) * r, Z + Math.sin(b) * r];
      this.quad([pb[0], h0, pb[1]], [pa[0], h0, pa[1]], [pa[0], h1, pa[1]], [pb[0], h1, pb[1]], col);
      this.tri([X, h1, Z], [pb[0], h1, pb[1]], [pa[0], h1, pa[1]], top == null ? col : top);
    }
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  }
}

/* ---------------------------------------------------------------- surfaces
   What a colour is made of. The painted sheet sits at u 0 to 1; a plain colour carries its grain as a u below 0, which
   the sheet reads as its white edge and `pixelSurface` (look.js) reads as which grain to paint. */
export const WOOD = 0, PLAIN = 1, CROSS = 2, CLOTH = 3, STONE = 4;

const rgb = new Map(), tint = new THREE.Color();
const colOf = (c) => { let q = rgb.get(c); if (!q) { tint.set(c); rgb.set(c, q = [tint.r, tint.g, tint.b]); } return q; };
const ID = new THREE.Matrix4(), tmp = new THREE.Matrix4(), eu = new THREE.Euler(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
const stamps = new Map();
/* a piece's own circles, so a row of ten stools does not work out ten circles */
const circ = new Map();
const circle = (n, ph) => { const k = n + ':' + ph; let c = circ.get(k); if (!c) { c = []; for (let i = 0; i <= n; i++) { const a = ph + i / n * TAU; c.push([Math.cos(a), Math.sin(a)]); } circ.set(k, c); } return c; };

export class Prop extends Batch {
  constructor(size = 1500) { super(); this.n = 0; this.P = new Float32Array(size * 9); this.N = new Float32Array(size * 9); this.C = new Float32Array(size * 9); this.U = new Float32Array(size * 6); this.m = ID.clone(); this.st = []; this.kind = WOOD; this.foot = false; }
  get p() { return this.P.subarray(0, this.n * 3); }
  set p(v) { /* the plain batch starts with a list here; this one keeps its own */ }
  grow() { for (const k of ['P', 'N', 'C', 'U']) { const a = new Float32Array(this[k].length * 2); a.set(this[k]); this[k] = a; } }
  /* one corner: where it is, which way it faces, its colour, its place on the sheet */
  v(x, y, z, nx, ny, nz, c, u, w) {
    const i = this.n * 3; if (i + 3 > this.P.length) this.grow();
    const e = this.m.elements, Y = e[1] * x + e[5] * y + e[9] * z + e[13];
    this.P[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; this.P[i + 1] = Y; this.P[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    let a = e[0] * nx + e[4] * ny + e[8] * nz, b = e[1] * nx + e[5] * ny + e[9] * nz, d = e[2] * nx + e[6] * ny + e[10] * nz; const l = Math.sqrt(a * a + b * b + d * d) || 1;
    this.N[i] = a / l; this.N[i + 1] = b / l; this.N[i + 2] = d / l;
    /* what stands on the floor is a little darker where it meets it */
    const f = this.foot && Y < 0.34 ? 0.6 + 0.4 * Math.max(0, Y) / 0.34 : 1;
    this.C[i] = c[0] * f; this.C[i + 1] = c[1] * f; this.C[i + 2] = c[2] * f;
    const j = this.n * 2; this.U[j] = u; this.U[j + 1] = w; this.n++;
    if (this.n % 3 === 0) this.tg.push(this.cur);
  }
  /* a triangle and a four cornered face with one flat side; the old boxes come through here */
  tri(a, b, c, col, uv) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    const x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx, q = colOf(col), k = -1 - this.kind;
    this.v(a[0], a[1], a[2], x, y, z, q, uv ? uv[0] : k, uv ? uv[1] : 0.5); this.v(b[0], b[1], b[2], x, y, z, q, uv ? uv[2] : k, uv ? uv[3] : 0.5); this.v(c[0], c[1], c[2], x, y, z, q, uv ? uv[4] : k, uv ? uv[5] : 0.5);
  }
  part(keep) { return this.some(i => keep(this.tg[i])); }
  /* a copy with only the triangles whose number passes */
  some(ok) {
    const b = new Prop(1), on = []; for (let i = 0; i < this.tg.length; i++) if (ok(i)) on.push(i);
    const n = on.length; b.P = new Float32Array(n * 9); b.N = new Float32Array(n * 9); b.C = new Float32Array(n * 9); b.U = new Float32Array(n * 6);
    on.forEach((i, o) => { b.P.set(this.P.subarray(i * 9, i * 9 + 9), o * 9); b.N.set(this.N.subarray(i * 9, i * 9 + 9), o * 9); b.C.set(this.C.subarray(i * 9, i * 9 + 9), o * 9); b.U.set(this.U.subarray(i * 6, i * 6 + 6), o * 6); b.tg.push(this.tg[i]); });
    b.n = n * 3; return b;
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry(), n = this.n;
    g.setAttribute('position', new THREE.BufferAttribute(this.P.slice(0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.N.slice(0, n * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.C.slice(0, n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(this.U.slice(0, n * 2), 2));
    return new THREE.Mesh(g, mat);
  }

  /* ------------------------------------------------ where the work is */
  /* stand at a spot on the floor (or at height h), turned; no arguments goes back to the building's own metres */
  go(x, y, turn = 0, h = 0) { this.st.length = 0; if (x == null) this.m.copy(ID); else this.m.makeRotationY(turn).setPosition(W(x), h, Zof(y)); return this; }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { this.st.push(this.m.clone()); tmp.makeRotationFromEuler(eu.set(rx, ry, rz)); tmp.scale(v0.set(sx, sy, sz)); tmp.setPosition(x, y, z); this.m.multiply(tmp); return this; }
  pop() { this.m.copy(this.st.pop()); return this; }
  as(kind) { this.kind = kind; return this; }
  /* a part made once and set down many times: a chair, a stool, a ball. `key` names it, its colours and level and all */
  stamp(key, make) { let s = stamps.get(key); if (!s) { s = new Prop(200); s.foot = this.foot; make(s); stamps.set(key, s); } return this.put(s); }
  /* what another batch made, set down here. It was made at the origin and its shade is in it already */
  put(s) {
    const n = s.n, o = this.n, e = this.m.elements, a = s.P, b = s.N; while ((o + n) * 3 > this.P.length) this.grow();
    { const P = this.P, N = this.N; for (let i = 0, j = o * 3; i < n * 3; i += 3, j += 3) { const x = a[i], y = a[i + 1], z = a[i + 2], u = b[i], v = b[i + 1], w = b[i + 2];
      P[j] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      N[j] = e[0] * u + e[4] * v + e[8] * w; N[j + 1] = e[1] * u + e[5] * v + e[9] * w; N[j + 2] = e[2] * u + e[6] * v + e[10] * w; } }
    this.C.set(s.C.subarray(0, n * 3), o * 3); this.U.set(s.U.subarray(0, n * 2), o * 2); this.n += n; for (let i = 0; i < n; i += 3) this.tg.push(this.cur); return this;
  }

  /* ------------------------------------------------ the shapes */
  /* A BOX WITH ITS EDGES EASED. `r` is how much, 0 for a plain one. A face keeps its own facing and only the eased edge
     turns the light, so a small box reads as a made thing. `t` paints faces from the sheet: { top, front, back, east,
     west }, in the box's own colour, or in `tc` for a picture that has colours of its own. No underside unless asked for. */
  bx(x0, x1, y0, y1, z0, z1, col, o = {}) {
    const L = [[x0, x1], [y0, y1], [z0, z1]], r = Math.min(o.r == null ? 0.012 : o.r, (x1 - x0) * 0.45, (y1 - y0) * 0.45, (z1 - z0) * 0.45), c = colOf(col), ct = o.top == null ? c : colOf(o.top), k = -1 - this.kind, t = o.t || {}, off = o.off || '', tc = o.tc == null ? null : colOf(o.tc);
    /* the corner at signs s, on the face of axis a */
    const at = (a, s) => [0, 1, 2].map(i => i === a ? L[i][s[i]] : L[i][s[i]] + (s[i] ? -r : r));
    const put = (vs, ns, cc, uvs) => {   // vs in a ring; turned round if it would face inward
      const [a, b, d] = vs, gx = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), gy = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), gz = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
      let s = 0; for (const n of ns) s += gx * n[0] + gy * n[1] + gz * n[2];
      const ord = vs.length === 3 ? [[0, 1, 2]] : [[0, 1, 2], [0, 2, 3]];
      for (const q of ord) for (const i of s < 0 ? [q[0], q[2], q[1]] : q) { const p = vs[i], n = ns[i], w = uvs && uvs[i]; this.v(p[0], p[1], p[2], n[0], n[1], n[2], cc, w ? w[0] : k, w ? w[1] : 0.5); }
    };
    const nm = (a, s) => { const n = [0, 0, 0]; n[a] = s[a] ? 1 : -1; return n; };
    const NAME = [['west', 'east'], ['under', 'top'], ['back', 'front']];
    for (let a = 0; a < 3; a++) for (let q = 0; q < 2; q++) {
      const f = NAME[a][q]; if (f === 'under' && !o.under || off.includes(f)) continue;
      const b = (a + 1) % 3, d = (a + 2) % 3, vs = [], uvs = t[f] ? [] : null, R = uvs && ART[t[f]];
      for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const s = [0, 0, 0]; s[a] = q; s[b] = i; s[d] = j; const p = at(a, s); vs.push(p);
        if (uvs) { const fx = (p[0] - x0 - r) / (x1 - x0 - 2 * r || 1), fy = (p[1] - y0 - r) / (y1 - y0 - 2 * r || 1), fz = (p[2] - z0 - r) / (z1 - z0 - 2 * r || 1);
          const u = a === 1 ? (o.spin ? 1 - fz : fx) : a === 2 ? (q ? fx : 1 - fx) : (q ? 1 - fz : fz), w = a === 1 ? (o.spin ? 1 - fx : 1 - fz) : fy; uvs.push([R[0] + u * (R[2] - R[0]), R[1] + w * (R[3] - R[1])]); }
      }
      const n = nm(a, vs[0].map((_, i) => i === a ? q : 0)); put(vs, [n, n, n, n], uvs && tc ? tc : f === 'top' ? ct : c, uvs);
    }
    if (!r) return this;
    for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, d = (a + 2) % 3;   // the edge between faces a and b, running along d
      for (const i of [0, 1]) for (const j of [0, 1]) {
        if (!o.under && (a === 1 && !i || b === 1 && !j)) continue;
        const s0 = [0, 0, 0]; s0[a] = i; s0[b] = j; const s1 = s0.slice(); s1[d] = 1;
        const tp = a === 1 && i || b === 1 && j; put([at(a, s0), at(a, s1), at(b, s1), at(b, s0)], [nm(a, s0), nm(a, s1), nm(b, s1), nm(b, s0)], tp ? ct : c);
      } }
    for (const i of [0, 1]) for (const j of o.under ? [0, 1] : [1]) for (const l of [0, 1]) { const s = [i, j, l]; put([at(0, s), at(1, s), at(2, s)], [nm(0, s), nm(1, s), nm(2, s)], j ? ct : c); }
    return this;
  }
  /* the same box in the building's metres, in place of `box` */
  rbox(x0, x1, y0, y1, h0, h1, col, o) { return this.bx(W(this.px(x0)), W(this.px(x1)), h0, h1, Zof(this.py(y1)), Zof(this.py(y0)), col, o); }
  cyl(x, y, r, h0, h1, col, n = 10, top) {
    const b = Math.min(0.012, r * 0.25, (h1 - h0) * 0.3);
    this.push(W(this.px(x)), 0, Zof(this.py(y))); this.lathe([[r, h0], [r, h1 - b], [r - b, h1], [0, h1, top]], n, col); this.pop();
  }
  /* A TURNED SHAPE: [radius, height, colour] from the bottom up, round the y axis. A sharp step in the profile stays
     sharp and a gentle one is smooth. `sx`, `sz` squash it, `a0`, `a1` cut a slice. */
  lathe(prof, n, col, o = {}) {
    const sx = o.sx || 1, sz = o.sz || 1, C = circle(n, o.ph || 0), k = -1 - this.kind, S = [];
    for (let i = 0; i + 1 < prof.length; i++) { const dr = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], l = Math.hypot(dr, dy) || 1; S.push([dy / l, -dr / l]); }
    const mix = (a, b) => !b || a[0] * b[0] + a[1] * b[1] < 0.45 ? a : [a[0] + b[0], a[1] + b[1]];
    const i0 = o.a0 == null ? 0 : Math.round(o.a0 * n), i1 = o.a1 == null ? n : Math.round(o.a1 * n);
    for (let i = 0; i < S.length; i++) {
      const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], na = mix(S[i], S[i - 1]), nb = mix(S[i], S[i + 1]), c = colOf(prof[i + 1][2] != null ? prof[i + 1][2] : col), N = o.flat ? S[i] : null, A = N || na, B = N || nb;
      for (let j = i0; j < i1; j++) {
        const [ca, sa] = C[j], [cb, sb] = C[j + 1]; let [ma, qa] = [ca, sa], [mb, qb] = [cb, sb]; if (o.flat) { ma = mb = (ca + cb) / 2; qa = qb = (sa + sb) / 2; }
        const a = (r, y, q, w, e, f, g) => this.v(q * r * sx, y, w * r * sz, e * g[0] / sx, g[1], f * g[0] / sz, c, k, 0.5);
        if (r0 > 1e-5) { a(r0, y0, cb, sb, mb, qb, A); a(r0, y0, ca, sa, ma, qa, A); a(r1, y1, ca, sa, ma, qa, B); }
        if (r1 > 1e-5) { a(r0, y0, cb, sb, mb, qb, A); a(r1, y1, ca, sa, ma, qa, B); a(r1, y1, cb, sb, mb, qb, B); }
      }
    }
    return this;
  }
  /* a flat disc facing up, plain or cut from the sheet, and a flat ring */
  disc(x, y, z, r, col, cell, n = 12, sz = 1, ph = 0) {
    const C = circle(n, ph), c = colOf(col), R = cell && ART[cell], k = -1 - this.kind, uv = (a, b) => R ? [R[0] + (0.5 + a / 2) * (R[2] - R[0]), R[1] + (0.5 - b / 2) * (R[3] - R[1])] : [k, 0.5];
    for (let i = 0; i < n; i++) { const [a, b] = C[i], [d, e] = C[i + 1]; this.v(x, y, z, 0, 1, 0, c, ...uv(0, 0)); this.v(x + d * r, y, z + e * r * sz, 0, 1, 0, c, ...uv(d, e)); this.v(x + a * r, y, z + b * r * sz, 0, 1, 0, c, ...uv(a, b)); }
    return this;
  }
  ring(x, y, z, r0, r1, col, n = 16) {
    const C = circle(n, 0), c = colOf(col), k = -1 - this.kind, a = (r, q) => this.v(x + q[0] * r, y, z + q[1] * r, 0, 1, 0, c, k, 0.5);
    for (let i = 0; i < n; i++) { const p = C[i], q = C[i + 1]; a(r0, q); a(r1, q); a(r1, p); a(r0, q); a(r1, p); a(r0, p); }
    return this;
  }
  /* a round bar bent through these points, closed into a loop if asked. `r` is one radius or one a point */
  tube(pts, r, col, n = 6, loop) {
    const m = pts.length, c = colOf(col), k = -1 - this.kind, C = circle(n, 0), rings = [], R = (i) => typeof r === 'number' ? r : r[i];
    let nrm = null; const t = v0, b = v1, q = v2;
    for (let i = 0; i < m; i++) {
      const a = pts[loop ? (i + m - 1) % m : Math.max(0, i - 1)], d = pts[loop ? (i + 1) % m : Math.min(m - 1, i + 1)];
      t.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]).normalize();
      if (!nrm) nrm = Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      nrm.addScaledVector(t, -nrm.dot(t)); if (nrm.lengthSq() < 1e-6) nrm.set(t.y, t.z, t.x).addScaledVector(t, -(t.y * t.x + t.z * t.y + t.x * t.z)); nrm.normalize(); b.crossVectors(t, nrm);
      rings.push(C.map(([e, f]) => { q.copy(nrm).multiplyScalar(e).addScaledVector(b, f); return [pts[i][0] + q.x * R(i), pts[i][1] + q.y * R(i), pts[i][2] + q.z * R(i), q.x, q.y, q.z]; }));
    }
    if (loop) rings.push(rings[0]);
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) { const A = rings[i][j], B = rings[i][j + 1], D = rings[i + 1][j + 1], E = rings[i + 1][j]; for (const s of [A, B, D, A, D, E]) this.v(s[0], s[1], s[2], s[3], s[4], s[5], c, k, 0.5); }
    return this;
  }
  rod(a, b, r, col, n = 6) { return this.tube([a, b], r, col, n); }
  /* a bar lying round a circle, flat on the floor or a shelf: piping, a foot ring, a hoop */
  hoop(x, y, z, R, r, col, n = 14, m = 5, sz = 1) { const p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; p.push([x + Math.cos(a) * R, y, z + Math.sin(a) * R * sz]); } return this.tube(p, r, col, m, true); }
  ball(x, y, z, r, col, n = 8, m = 4, sy = 1) { const p = []; for (let i = 0; i <= m; i++) { const a = -Math.PI / 2 + Math.PI * i / m; p.push([Math.max(0, Math.cos(a) * r), Math.sin(a) * r * sy]); } this.push(x, y, z); this.lathe(p, n, col); return this.pop(); }
  /* a square timber from one point to another, w wide and h deep */
  beam(a, b, w, h, col, o) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz);
    this.st.push(this.m.clone()); tmp.lookAt(v0.set(dx, dy, dz), v1.set(0, 0, 0), Math.abs(dy) > l * 0.95 ? v2.set(0, 0, 1) : v2.set(0, 1, 0)); tmp.setPosition(a[0], a[1], a[2]); this.m.multiply(tmp);
    this.bx(-w / 2, w / 2, -h / 2, h / 2, 0, l, col, { r: 0, under: true, ...o }); return this.pop();
  }
  /* a shape sawn from a board: its outline [x, y] seen from the front, and how thick. A painted front if asked. */
  sawn(pts, z0, z1, col, o = {}) {
    let A = 0; pts.forEach(([u, w], i) => { const [a, b] = pts[(i + 1) % pts.length]; A += u * b - a * w; });
    const P = A < 0 ? pts.slice().reverse() : pts, c = colOf(col), cs = colOf(o.side == null ? col : o.side), k = -1 - this.kind, R = o.front && ART[o.front];
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [x, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const uv = ([x, y]) => R ? [R[0] + (x - x0) / (x1 - x0) * (R[2] - R[0]), R[1] + (y - y0) / (y1 - y0) * (R[3] - R[1])] : [k, 0.5];
    const F = THREE.ShapeUtils.triangulateShape(P.map(q => new THREE.Vector2(q[0], q[1])), []);
    for (const f of F) { for (const i of f) this.v(P[i][0], P[i][1], z1, 0, 0, 1, c, ...uv(P[i])); if (o.back) for (const i of [f[0], f[2], f[1]]) this.v(P[i][0], P[i][1], z0, 0, 0, -1, c, ...uv(P[i])); }
    if (z1 > z0) P.forEach((a, i) => { const b = P[(i + 1) % P.length], nx = b[1] - a[1], ny = a[0] - b[0]; for (const [q, z] of [[a, z0], [b, z0], [b, z1], [a, z0], [b, z1], [a, z1]]) this.v(q[0], q[1], z, nx, ny, 0, cs, k, 0.5); });
    return this;
  }
  /* a picture facing out of the front, and one lying flat. `spin` turns it a quarter one way, -1 the other */
  pic(x0, x1, y0, y1, z, cell, col = 0xffffff) { const c = colOf(col), R = ART[cell]; for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) this.v(i ? x1 : x0, j ? y1 : y0, z, 0, 0, 1, c, R[i ? 2 : 0], R[j ? 3 : 1]); return this; }
  mat(x0, x1, z0, z1, y, cell, col = 0xffffff, spin) { const c = colOf(col), R = ART[cell]; for (const [i, j] of [[0, 1], [1, 1], [1, 0], [0, 1], [1, 0], [0, 0]]) { const a = spin ? (spin < 0 ? j : 1 - j) : i, b = spin ? (spin < 0 ? 1 - i : i) : 1 - j; this.v(i ? x1 : x0, y, j ? z1 : z0, 0, 1, 0, c, R[a ? 2 : 0], R[b ? 3 : 1]); } return this; }
  /* a plain flat patch on the front, for a line or a tag */
  patch(x0, x1, y0, y1, z, col) { this.tri([x0, y0, z], [x1, y0, z], [x1, y1, z], col); this.tri([x0, y0, z], [x1, y1, z], [x0, y1, z], col); return this; }
  lay(x0, x1, z0, z1, y, col) { this.tri([x0, y, z1], [x1, y, z1], [x1, y, z0], col); this.tri([x0, y, z1], [x1, y, z0], [x0, y, z0], col); return this; }
  /* A PICTURE FRAME, or any moulding round a rectangle: [half width, half height, z] from the outside in */
  mould(x, y, loops, col) {
    const Q = ([w, h, z]) => [[x - w, y - h, z], [x + w, y - h, z], [x + w, y + h, z], [x - w, y + h, z]];
    for (let i = 0; i + 1 < loops.length; i++) { const a = Q(loops[i]), b = Q(loops[i + 1]); for (let j = 0; j < 4; j++) { const e = (j + 1) % 4; this.quad(a[j], a[e], b[e], b[j], col); } }
    return this;
  }
  /* a leaf: from its foot to its tip, wide in the middle, seen from both sides */
  leaf(a, b, w, col, dark, lift = 0) {
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + lift, (a[2] + b[2]) / 2], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, s = [m[0] - dz / l * w, m[1], m[2] + dx / l * w], t = [m[0] + dz / l * w, m[1], m[2] - dx / l * w];
    this.tri(a, s, b, col); this.tri(a, b, t, col); if (dark != null) { this.tri(a, b, s, dark); this.tri(a, t, b, dark); }
    return this;
  }
}
