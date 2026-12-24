/* Run The Pub: relief. (WHY.md) */
import * as THREE from './three.min.js?v=1';
import { isLite, LEAN, after } from './look.js?v=36';

/* box blur, twice, there and back. `wrap` for a painting that repeats */
const reach = (m, r, wrap) => { const t = new Int32Array(m + 2 * r + 1); for (let i = 0; i < t.length; i++) { const q = i - r; t[i] = wrap ? (q % m + m) % m : q < 0 ? 0 : q >= m ? m - 1 : q; } return t; };   // where each dot's neighbours are
function pass(s, d, W, H, dx, dy, r, X) { const n = 1 / (2 * r + 1); for (let y = 0; y < H; y++) { const o = y * dy; let t = 0; for (let k = 0; k <= 2 * r; k++) t += s[X[k] * dx + o]; for (let x = 0; x < W; x++) { d[x * dx + o] = t * n; t += s[X[x + 2 * r + 1] * dx + o] - s[X[x] * dx + o]; } } }
function blur(a, w, h, r, wrap) { const b = new Float32Array(a.length), X = reach(w, r, wrap), Y = reach(h, r, wrap); for (let k = 0; k < 2; k++) { pass(a, b, w, h, 1, w, r, X); pass(b, a, h, w, w, 1, r, Y); } return a; }
/* the lightest (`up` 1) or the darkest (-1) of a dot and two either side */
function most(s, d, W, H, dx, dy, X, up) { for (let y = 0; y < H; y++) { const o = y * dy; for (let x = 0; x < W; x++) { let v = -9; for (let k = 0; k < 5; k++) { const q = s[X[x + k] * dx + o] * up; if (q > v) v = q; } d[x * dx + o] = v * up; } } }

/* A PAINTING'S RELIEF: r and g lean, b is how dull, a is how deep. (WHY.md) */
export function reliefOf(can, deep = 1) {
  const w = can.width, h = can.height, d = can.getContext('2d').getImageData(0, 0, w, h).data, N = w * h, L = new Float32Array(N), A = new Float32Array(N), B = new Float32Array(N), C = new Float32Array(N);
  for (let i = 0; i < N; i++) L[i] = (d[i * 4] * 0.35 + d[i * 4 + 1] * 0.5 + d[i * 4 + 2] * 0.15) / 255;
  /* its thin dark lines closed up */
  const X = reach(w, 2, true), Y = reach(h, 2, true); most(L, B, w, h, 1, w, X, 1); most(B, A, h, w, w, 1, Y, 1); most(A, C, w, h, 1, w, X, -1); most(C, B, h, w, w, 1, Y, -1);
  const G = new Float32Array(N); for (let i = 0; i < N; i++) G[i] = Math.min(1, (B[i] - L[i]) * 5);
  /* eased, or it glitters */
  const S = blur(G.slice(), w, h, 3, true), E = blur(G.slice(), w, h, 1, true), F = blur(L.slice(), w, h, 1, true), H = A;
  for (let i = 0; i < N; i++) H[i] = -1.4 * E[i] - 2.2 * S[i] + 1.9 * F[i];
  const out = new Uint8Array(N * 4), c = (v) => Math.max(0, Math.min(255, v));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, o = ((h - 1 - y) * w + x) * 4, r = y * w;
    out[o] = c(128 + (H[r + (x ? x - 1 : w - 1)] - H[r + (x + 1 < w ? x + 1 : 0)]) * 90 * deep); out[o + 1] = c(128 + (H[(y + 1 < h ? i + w : x)] - H[(y ? i - w : N - w + x)]) * 90 * deep);
    out[o + 2] = c(105 + G[i] * 110 + (0.3 - L[i]) * 120); out[o + 3] = c(255 - G[i] * 90 - S[i] * 150);
  }
  const t = new THREE.DataTexture(out, w, h); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = 1006; t.minFilter = 1008; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

/* A FLOOR OR A WALL WITH ITS RELIEF. (WHY.md) */
export function reliefed(mat, tex, ground) {
  mat.userData.relief = true;
  mat.onBeforeCompile = (sh) => {
    const on = !isLite(); sh.uniforms.rlf = { value: tex }; if (ground) sh.uniforms.gnd = { value: ground };
    sh.vertexShader = after(after(sh.vertexShader, '#include <common>', 'varying vec2 vRaw;'), '#include <uv_vertex>', 'vRaw = uv;');
    let f = after(sh.fragmentShader, '#include <common>', 'varying vec2 vRaw; uniform sampler2D rlf; uniform sampler2D gnd; vec4 rl; vec4 gd;' + LEAN);
    f = after(f, '#include <color_fragment>', (on ? 'rl = texture2D(rlf, vMapUv, 0.4); diffuseColor.rgb *= rl.a * 1.16;' : '') + (ground ? 'gd = texture2D(gnd, vRaw); diffuseColor.rgb *= gd.r * (1.0 + 0.3 * gd.g);'
      : ground === null ? '' : 'diffuseColor.rgb *= (1.0 - 0.5 * exp(-vRaw.y * 14.0)) * (1.0 - 0.45 * exp(-vRaw.x * 24.0)) * (1.0 - 0.45 * exp(-(1.0 - vRaw.x) * 24.0));'));
    if (on) {
      f = after(f, '#include <roughnessmap_fragment>', ground ? 'roughnessFactor = clamp(mix(roughnessFactor * (0.55 + rl.b), 0.56, gd.g * 0.75), 0.12, 1.0);' : 'roughnessFactor = clamp(roughnessFactor * (0.55 + rl.b), 0.1, 1.0);');
      f = after(f, '#include <normal_fragment_maps>', 'normal = lean(normal, vMapUv, (rl.rg * 2.0 - 1.004) * (0.45 + 0.55 * smoothstep(0.1, 0.7, length(fwidth(vMapUv)) * 256.0)));');
    }
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'rlf' + (ground ? 'g' : ground === null ? 'f' : 'w') + isLite();
  return mat;
}

/* THE FLOOR'S SHADE AND WEAR, one small picture for the whole floor. (WHY.md) */
const CELL = 0.08;
export function createGround() {
  const tex = new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1); tex.magFilter = tex.minFilter = 1006; tex.needsUpdate = true;
  let want = null, from = null, t = 1;
  /* `geos` are shapes in the room's own scale `K`, `walks` are [x0, y0, x1, y1] in metres */
  function set(wide, K, geos, walks, calm) {
    const w = Math.round((wide + 0.4) / CELL), h = Math.round(14.4 / CELL), N = w * h, F = [0, 1, 2].map(() => new Float32Array(N)), P = new Float32Array(N);
    const cx = (X) => (X * K + 4.2) / CELL, cy = (Z) => (7.2 - Z * K) / CELL;
    for (const g of geos) {
      const p = g.attributes.position.array;
      for (let i = 0; i < p.length; i += 9) {
        const top = Math.max(p[i + 1], p[i + 4], p[i + 7]), low = Math.min(p[i + 1], p[i + 4], p[i + 7]); if (top < 0.06 || low > 1.5) continue;
        const a = F[low < 0.28 ? 0 : low < 0.75 ? 1 : 2], x0 = cx(p[i]), y0 = cy(p[i + 2]), x1 = cx(p[i + 3]), y1 = cy(p[i + 5]), x2 = cx(p[i + 6]), y2 = cy(p[i + 8]);
        const area = Math.abs((x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)) / 2;
        /* a side that comes down to the floor is a line there */
        if (low < 0.28) { let ax = x0, ay = y0, bx = x1, by = y1; if (p[i + 1] === top && p[i + 7] < top) { ax = x2; ay = y2; } else if (p[i + 4] === top) { bx = x2; by = y2; } const n = Math.min(400, Math.ceil(Math.hypot(bx - ax, by - ay) * 1.5)) || 1; for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n | 0, y = ay + (by - ay) * k / n | 0; if (x >= 0 && y >= 0 && x < w && y < h) a[y * w + x] += 0.5; } }
        if (area < 1.5) { const x = (x0 + x1 + x2) / 3 | 0, y = (y0 + y1 + y2) / 3 | 0; if (x >= 0 && y >= 0 && x < w && y < h) a[y * w + x] += area + 0.12; continue; }
        const s = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0) > 0 ? 1 : -1;
        for (let y = Math.max(0, Math.min(y0, y1, y2) | 0), ye = Math.min(h - 1, Math.max(y0, y1, y2)); y <= ye; y++) for (let x = Math.max(0, Math.min(x0, x1, x2) | 0), xe = Math.min(w - 1, Math.max(x0, x1, x2)); x <= xe; x++) {
          const u = x + 0.5, v = y + 0.5; if (((x1 - x0) * (v - y0) - (u - x0) * (y1 - y0)) * s >= 0 && ((x2 - x1) * (v - y1) - (u - x1) * (y2 - y1)) * s >= 0 && ((x0 - x2) * (v - y2) - (u - x2) * (y0 - y2)) * s >= 0) a[y * w + x] = 1;
        }
      }
    }
    for (const a of F) for (let i = 0; i < N; i++) if (a[i] > 1) a[i] = 1;
    const near = blur(F[0].slice(), w, h, 1), D = [[3, 2.1], [4, 1.4], [6, 1.0]].map(([r, k], i) => blur(F[i], w, h, r).map(v => Math.exp(-v * k)));
    for (const [x0, y0, x1, y1] of walks) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / CELL); let was = -1; for (let i = 0; i <= n; i++) { const x = (x0 + (x1 - x0) * i / n + 0.2) / CELL | 0, y = (y0 + (y1 - y0) * i / n + 0.2) / CELL | 0, q = y * w + x; if (x >= 0 && y >= 0 && x < w && y < h && q !== was) { was = q; P[q] += 1; } } }
    blur(P, w, h, 3);
    const out = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { out[i * 4] = 255 * Math.max(0.2, D[0][i] * D[1][i] * D[2][i] * (1 - 0.45 * near[i])); out[i * 4 + 1] = 255 * (1 - Math.exp(-P[i] * 5)); }
    if (calm || !want || want.length !== out.length) { tex.dispose(); tex.image = { data: out.slice(), width: w, height: h }; t = 1; } else { from = tex.image.data.slice(); t = 0; }
    want = out; tex.needsUpdate = true;
  }
  return { tex, set, step(dt) { if (t >= 1) return; t = Math.min(1, t + dt * 2); const d = tex.image.data; for (let i = 0; i < d.length; i++) d[i] = from[i] + (want[i] - from[i]) * t; tex.needsUpdate = true; } };
}
