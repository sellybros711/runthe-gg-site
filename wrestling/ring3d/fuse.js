/* Run The Ropes 3D: one smooth body (Smooth style only).

   The rig builds a wrestler out of a few dozen simple pieces (ellipsoids for
   the chest, the pecs and the muscle bellies, capsules for the limbs, a ball
   for each hand and so on), each hung rigidly on one bone. Drawn as they are,
   they read as beads on a string. This file sculpts them into ONE surface.

   1. The body is stood in a rest pose (arms out, so they do not weld to the
      torso) and every piece is read as a signed distance field in its own
      local space: the zero surface is exactly the piece as drawn.
   2. The pieces are joined with a smooth minimum, so a shoulder flows into
      the arm, the pecs into the chest and the knee into the shin, the way a
      sculpted model does.
   3. Surface nets meshes the field, with normals from the field's gradient,
      so the skin shades smoothly with no faceting.
   4. Each vertex takes the colour of the nearest piece (so the trunks keep a
      clean line against the skin) and is weighted to the bones of every piece
      near it, so a joint bends as one skin, not two parts meeting.

   The bones, the poses, the IK and every clip are untouched: this only
   replaces what is drawn on them. */
import * as THREE from '../../assets/vendor/three-0.180.0/three.module.min.js';

function sdLocal(p, x, y, z) {
  switch (p.kind) {
    case 'sph': return Math.sqrt(x * x + y * y + z * z) - 1;
    case 'cap': { const cy = y < -2 ? -2 : (y > -1 ? -1 : y); const dy = y - cy; return Math.sqrt(x * x + dy * dy + z * z) - 1; }
    case 'cyl': {
      const t = Math.min(1, Math.max(0, y + 0.5)), r = 1 + (p.top - 1) * t;
      const a = Math.sqrt(x * x + z * z) - r, b = Math.abs(y) - 0.5;
      return Math.max(a, b) > 0 ? Math.sqrt(Math.max(a, 0) ** 2 + Math.max(b, 0) ** 2) : Math.max(a, b);
    }
    case 'box': {
      const qx = Math.abs(x) - 0.5, qy = Math.abs(y) - 0.5, qz = Math.abs(z) - 0.5;
      const o = Math.sqrt(Math.max(qx, 0) ** 2 + Math.max(qy, 0) ** 2 + Math.max(qz, 0) ** 2);
      return o + Math.min(Math.max(qx, Math.max(qy, qz)), 0);
    }
  }
  return 1e3;
}
/* the world distance, approximately: the local field scaled by the piece's
   smallest scale. The zero surface is exact; only the blend's reach varies. */
function sd(p, x, y, z) {
  const e = p.e;
  const lx = e[0] * x + e[4] * y + e[8] * z + e[12];
  const ly = e[1] * x + e[5] * y + e[9] * z + e[13];
  const lz = e[2] * x + e[6] * y + e[10] * z + e[14];
  return sdLocal(p, lx, ly, lz) * p.s;
}
function smin(a, b, k) { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }
// a piece marked sub is carved out (an eye socket, the line of the mouth), smoothly
function smax(a, b, k) { return -smin(-a, -b, k); }

/* prims: [{kind, top, e (root to local, column major), s, box:[x0,y0,z0,x1,y1,z1], col:THREE.Color, skin:0|1, bone}]
   returns a BufferGeometry in root space with color, aSkin, skinIndex, skinWeight */
export function fuseBody(prims, opts = {}) {
  const h = opts.cell || 0.045, k = opts.blend || 0.09;
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
  // carving pieces splat last, so they cut what is already there
  prims = prims.filter((p) => !p.sub).concat(prims.filter((p) => p.sub));
  for (const p of prims) { if (p.sub) continue; x0 = Math.min(x0, p.box[0]); y0 = Math.min(y0, p.box[1]); z0 = Math.min(z0, p.box[2]); x1 = Math.max(x1, p.box[3]); y1 = Math.max(y1, p.box[4]); z1 = Math.max(z1, p.box[5]); }
  const pad = k + h * 2; x0 -= pad; y0 -= pad; z0 -= pad; x1 += pad; y1 += pad; z1 += pad;
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1;
  const N = nx * ny * nz, F = new Float32Array(N).fill(0.6);
  const id = (i, j, l) => i + nx * (j + ny * l);
  /* splat each piece into the field over its own box, so the cost is the
     pieces' volumes and not the grid's times the piece count */
  for (const p of prims) {
    const i0 = Math.max(0, Math.floor((p.box[0] - k - x0) / h)), i1 = Math.min(nx - 1, Math.ceil((p.box[3] + k - x0) / h));
    const j0 = Math.max(0, Math.floor((p.box[1] - k - y0) / h)), j1 = Math.min(ny - 1, Math.ceil((p.box[4] + k - y0) / h));
    const l0 = Math.max(0, Math.floor((p.box[2] - k - z0) / h)), l1 = Math.min(nz - 1, Math.ceil((p.box[5] + k - z0) / h));
    for (let l = l0; l <= l1; l++) for (let j = j0; j <= j1; j++) {
      let n = id(i0, j, l); const y = y0 + j * h, z = z0 + l * h;
      const pk = p.k || k;
      if (p.sub) { for (let i = i0; i <= i1; i++, n++) { const d = sd(p, x0 + i * h, y, z); F[n] = smax(F[n], -d, pk); } }
      else for (let i = i0; i <= i1; i++, n++) { const d = sd(p, x0 + i * h, y, z); F[n] = smin(F[n], d, pk); }
    }
  }
  /* surface nets: a vertex in every cell the surface passes through, at the
     average of its edge crossings */
  const cx = nx - 1, cy = ny - 1, cz = nz - 1;
  const cellV = new Int32Array(cx * cy * cz).fill(-1);
  const P = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const co = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const v = new Float32Array(8);
  for (let l = 0; l < cz; l++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
    let neg = 0;
    for (let c = 0; c < 8; c++) { v[c] = F[id(i + co[c][0], j + co[c][1], l + co[c][2])]; if (v[c] < 0) neg++; }
    if (neg === 0 || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of E) {
      if ((v[a] < 0) === (v[b] < 0)) continue;
      const t = v[a] / (v[a] - v[b]);
      sx += co[a][0] + (co[b][0] - co[a][0]) * t; sy += co[a][1] + (co[b][1] - co[a][1]) * t; sz += co[a][2] + (co[b][2] - co[a][2]) * t; n++;
    }
    cellV[i + cx * (j + cy * l)] = P.length / 3;
    P.push(x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (l + sz / n) * h);
  }
  /* quads: every grid edge the surface crosses joins the four cells round it */
  const I = [];
  const cv = (i, j, l) => (i < 0 || j < 0 || l < 0 || i >= cx || j >= cy || l >= cz) ? -1 : cellV[i + cx * (j + cy * l)];
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
  for (let l = 0; l < nz; l++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const f0 = F[id(i, j, l)] < 0;
    if (i + 1 < nx && f0 !== (F[id(i + 1, j, l)] < 0)) quad(cv(i, j - 1, l - 1), cv(i, j, l - 1), cv(i, j, l), cv(i, j - 1, l), f0);
    if (j + 1 < ny && f0 !== (F[id(i, j + 1, l)] < 0)) quad(cv(i - 1, j, l - 1), cv(i - 1, j, l), cv(i, j, l), cv(i, j, l - 1), f0);
    if (l + 1 < nz && f0 !== (F[id(i, j, l + 1)] < 0)) quad(cv(i - 1, j - 1, l), cv(i, j - 1, l), cv(i, j, l), cv(i - 1, j, l), f0);
  }
  /* one pass of smoothing, pulled back onto the surface by the field */
  const nv = P.length / 3;
  const samp = (x, y, z) => {
    const fx = Math.min(nx - 1.001, Math.max(0, (x - x0) / h)), fy = Math.min(ny - 1.001, Math.max(0, (y - y0) / h)), fz = Math.min(nz - 1.001, Math.max(0, (z - z0) / h));
    const i = fx | 0, j = fy | 0, l = fz | 0, a = fx - i, b = fy - j, c = fz - l;
    const g = (di, dj, dl) => F[id(i + di, j + dj, l + dl)];
    return ((g(0, 0, 0) * (1 - a) + g(1, 0, 0) * a) * (1 - b) + (g(0, 1, 0) * (1 - a) + g(1, 1, 0) * a) * b) * (1 - c)
      + ((g(0, 0, 1) * (1 - a) + g(1, 0, 1) * a) * (1 - b) + (g(0, 1, 1) * (1 - a) + g(1, 1, 1) * a) * b) * c;
  };
  const grad = (x, y, z, out) => {
    const e = h * 0.75;
    out[0] = samp(x + e, y, z) - samp(x - e, y, z); out[1] = samp(x, y + e, z) - samp(x, y - e, z); out[2] = samp(x, y, z + e) - samp(x, y, z - e);
    const L = Math.hypot(out[0], out[1], out[2]) || 1; out[0] /= L; out[1] /= L; out[2] /= L; return out;
  };
  {
    const acc = new Float32Array(nv * 3), cnt = new Uint16Array(nv);
    for (let t = 0; t < I.length; t += 3) for (let q = 0; q < 3; q++) {
      const a = I[t + q], b = I[t + (q + 1) % 3];
      acc[a * 3] += P[b * 3]; acc[a * 3 + 1] += P[b * 3 + 1]; acc[a * 3 + 2] += P[b * 3 + 2]; cnt[a]++;
    }
    const g = [0, 0, 0];
    for (let a = 0; a < nv; a++) {
      if (!cnt[a]) continue;
      let x = P[a * 3] * 0.5 + acc[a * 3] / cnt[a] * 0.5, y = P[a * 3 + 1] * 0.5 + acc[a * 3 + 1] / cnt[a] * 0.5, z = P[a * 3 + 2] * 0.5 + acc[a * 3 + 2] / cnt[a] * 0.5;
      const d = samp(x, y, z); grad(x, y, z, g);
      P[a * 3] = x - g[0] * d; P[a * 3 + 1] = y - g[1] * d; P[a * 3 + 2] = z - g[2] * d;
    }
  }
  /* normals from the field; colour, skin and bone weights from the pieces near each vertex */
  const pos = new Float32Array(P), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), skin = new Float32Array(nv);
  const si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4);
  const g = [0, 0, 0], reach = k * 3, sig = k * 0.55;
  const wb = new Map();
  for (let a = 0; a < nv; a++) {
    const x = pos[a * 3], y = pos[a * 3 + 1], z = pos[a * 3 + 2];
    grad(x, y, z, g); nor[a * 3] = g[0]; nor[a * 3 + 1] = g[1]; nor[a * 3 + 2] = g[2];
    let best = null, bd = 1e9; wb.clear();
    for (const p of prims) {
      if (p.sub) continue;
      if (x < p.box[0] - reach || x > p.box[3] + reach || y < p.box[1] - reach || y > p.box[4] + reach || z < p.box[2] - reach || z > p.box[5] + reach) continue;
      const d = sd(p, x, y, z);
      if (d < bd) { bd = d; best = p; }
      if (d < reach) { const w = Math.exp(-Math.max(d, 0) / sig); wb.set(p.bone, (wb.get(p.bone) || 0) + w); }
    }
    /* baked ambient occlusion: march out along the normal; where the body's own
       field says the surface is closer than the step (an armpit, under a pec,
       between the legs), the crease darkens */
    let occ = 0;
    for (let q = 1; q <= 4; q++) { const t = q * h * 1.6; const f = samp(x + g[0] * t, y + g[1] * t, z + g[2] * t); occ += Math.max(0, t - f) / t / q; }
    const ao = Math.max(0.45, 1 - occ * 0.9);
    if (best) { col[a * 3] = best.col.r * ao; col[a * 3 + 1] = best.col.g * ao; col[a * 3 + 2] = best.col.b * ao; skin[a] = best.skin; }
    const top = [...wb.entries()].sort((m, n) => n[1] - m[1]).slice(0, 4);
    let tot = 0; for (const [, w] of top) tot += w;
    if (!top.length && best) { top.push([best.bone, 1]); tot = 1; }
    top.forEach(([b, w], q) => { si[a * 4 + q] = b; sw[a * 4 + q] = w / tot; });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSkin', new THREE.BufferAttribute(skin, 1));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nv * 2), 2));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  geo.setIndex(new THREE.BufferAttribute(nv > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1));
  geo.computeBoundingSphere();
  return geo;
}
