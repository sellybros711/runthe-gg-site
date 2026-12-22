/* Run The Course: the land. Rolling ground, a painted surface, and natural trees and rocks.
 *
 * The owner, 2026-11-30: "The shapes of the holes and a lot of natural elements are too geometric. I want
 * this to have a natural landscape feel." So the ground is no longer flat discs and strips:
 *
 *   THE HEIGHT FIELD. Gentle hills from a few octaves of smooth noise. The clubhouse grounds, the road and
 *   the range are flat; every tee, green, pad and pond sits on its own level shelf, so nothing that stands
 *   there tilts. H(x, y) is the height anywhere, and the renderer stands people, balls and rings on it.
 *   This is the picture only: the sim plays on its flat plan and never asks for a height.
 *
 *   THE SURFACE is one canvas laid over the whole property: the rough with soft patches and meadow
 *   flowers, fairways that curve along each hole and change width like a real one, mowing stripes, tee
 *   boxes, bunkers with a lip, ponds deep in the middle and shallow at the edge, cart paths that bend.
 *   The paint is in world units (the canvas carries the transform), and a fine grain texture is laid over
 *   it in the shader, so it holds up close.
 *
 *   ORGANIC SHAPES. Trees (rounded crowns made of lumpy blobs, and pines), bushes and rocks, with smooth
 *   normals and colour that darkens toward the ground, in one mesh.
 *
 * World x is east and y is north; three's X is x and Z is minus y. */

const hashN = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
/* an integer hash: fast, and the same everywhere */
const hash2 = (i, j, s) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(s | 0, 2147483647) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const smooth = t => t * t * (3 - 2 * t);
const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function vnoise(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), fx = smooth(x - i), fy = smooth(y - j);
  const a = hash2(i, j, s), b = hash2(i + 1, j, s), c = hash2(i, j + 1, s), d = hash2(i + 1, j + 1, s);
  const top = a + (b - a) * fx, bot = c + (d - c) * fx;
  return top + (bot - top) * fy;
}

/* A smooth line through a hole's points (Catmull-Rom), sampled every `every` units. A straight two point
   hole gets a slight natural bend, the same every time. */
export function spline(pts, every, seed) {
  let P = pts;
  if (P.length === 2) {
    const a = P[0], c = P[1], l = Math.hypot(c.x - a.x, c.y - a.y), bend = (hashN(seed) - 0.5) * 0.12 * l;
    P = [a, { x: (a.x + c.x) / 2 - (c.y - a.y) / l * bend, y: (a.y + c.y) / 2 + (c.x - a.x) / l * bend }, c];
  }
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    const n = Math.max(2, Math.ceil(Math.hypot(p2.x - p1.x, p2.y - p1.y) / every));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push({ x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
                 y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3) });
    }
  }
  out.push({ x: P[P.length - 1].x, y: P[P.length - 1].y });
  return out;
}
/* An irregular round outline: radius r, wobbling by `wob`, `n` points. Star shaped, so it fans from its middle. */
export function blobPts(x, y, r, seed, wob, n) {
  const p1 = hashN(seed) * 6.28, p2 = hashN(seed + 1) * 6.28, p3 = hashN(seed + 2) * 6.28, out = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, k = 1 + wob * (0.55 * Math.sin(a * 2 + p1) + 0.3 * Math.sin(a * 3 + p2) + 0.15 * Math.sin(a * 5 + p3));
    out.push({ x: x + Math.cos(a) * r * k, y: y + Math.sin(a) * r * k });
  }
  return out;
}

/* TILES: a big mesh of many small things (trees, turf) cut into a grid of tiles by where each triangle sits, so the
   tiles the camera cannot see are skipped, in the picture and in the shadows. Returns a group of meshes. */
export function tiled(THREE, p, n, c, material, size) {
  const T = size || 60, buckets = new Map();
  for (let i = 0; i < p.length; i += 9) {
    const cx = (p[i] + p[i + 3] + p[i + 6]) / 3, cz = (p[i + 2] + p[i + 5] + p[i + 8]) / 3, key = Math.floor(cx / T) + ',' + Math.floor(cz / T);
    let b = buckets.get(key); if (!b) { b = { p: [], n: [], c: [] }; buckets.set(key, b); }
    for (let k = 0; k < 9; k++) { b.p.push(p[i + k]); if (n) b.n.push(n[i + k]); b.c.push(c[i + k]); }
  }
  const g = new THREE.Group();
  for (const b of buckets.values()) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
    if (n) geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); else geo.computeVertexNormals();
    geo.computeBoundingSphere();
    g.add(new THREE.Mesh(geo, material));
  }
  return g;
}

export function createLand(THREE, map, opts) {
  const b = map.bounds, M = 12, X0 = b.x0 - M, Y0 = b.y0 - M, W = b.x1 - b.x0 + 2 * M, D = b.y1 - b.y0 + 2 * M;

  /* ---- the height field, kept at the ground mesh's own points (every 3 units) ---- */
  const GS = 3, GX = Math.ceil(W / GS) + 1, GY = Math.ceil(D / GS) + 1, mh = new Float32Array(GX * GY);
  /* flat ground: the clubhouse grounds, tee 1 and the starter, the range, and the road along the south */
  const FLAT = [[-34, 44, -52, 16], [-16, 18, 12, 25]].concat(map.land && map.land !== 'home' && map.range ? [[map.range.x - map.range.w / 2 - 4, map.range.x + map.range.w / 2 + 4, map.range.y - map.range.d / 2 - 5, map.range.y + map.range.d / 2 + 5]] : [[-68, -24, -35, -6]]);   // the range is where the land puts it
  const roadTop = map.road.y + 7;
  /* THE SHORE (a property by the sea has map.coast, the line where the land meets the water, west to east along the
     north and then down the east side). shoreD is how far a point is from it: more than 0 on land, less in the sea. */
  const coast = map.coast ? map.coast.map(p => ({ x: p[0], y: p[1] })) : null;
  const seaPoly = coast ? coast.concat([{ x: coast[coast.length - 1].x, y: Y0 - 400 }, { x: X0 - 600, y: Y0 - 400 }, { x: X0 - 600, y: coast[0].y }]) : null;
  function shoreD(x, y) {
    if (!coast) return 1e6;
    let best = 1e9, inside = false;
    for (let i = 1; i < coast.length; i++) { const a = coast[i - 1], c = coast[i], vx = c.x - a.x, vy = c.y - a.y, t = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / (vx * vx + vy * vy || 1))), dd = Math.hypot(x - a.x - vx * t, y - a.y - vy * t); if (dd < best) best = dd; }
    for (let i = 0, j = seaPoly.length - 1; i < seaPoly.length; j = i++) { const a = seaPoly[i], c = seaPoly[j]; if ((a.y > y) !== (c.y > y) && x < (c.x - a.x) * (y - a.y) / (c.y - a.y) + a.x) inside = !inside; }
    return inside ? best : -best;
  }
  function rawAt(x, y) {
    if (coast) { const sd = shoreD(x, y);
      if (sd <= 0) return Math.max(-1.7, sd * 0.32);                       // the sea bed falls away from the beach
      if (sd < 26) { let wf = y < roadTop ? 1 : 1 - step(roadTop, roadTop + 6, y); for (const [x0, x1, y0, y1] of FLAT) { const dx = Math.max(x0 - x, 0, x - x1), dy = Math.max(y0 - y, 0, y - y1); wf = Math.max(wf, 1 - step(0, 9, Math.hypot(dx, dy))); }
        /* the beach is level with the water's edge, then the dunes stand behind it, then the land is the land */
        const dune = step(3, 8, sd) * (1 - step(11, 18, sd)) * (0.25 + vnoise(x / 6, y / 6, 7) * 1.5), inland = step(6, 26, sd);
        const n = (vnoise(x / 36, y / 36, 1) - 0.5) * 3.6 + (vnoise(x / 16, y / 16, 2) - 0.5) * 1.4;
        return (n * inland + dune) * (1 - wf) + 0.02; } }
    let wf = y < roadTop ? 1 : 1 - step(roadTop, roadTop + 6, y);
    for (const [x0, x1, y0, y1] of FLAT) { const dx = Math.max(x0 - x, 0, x - x1), dy = Math.max(y0 - y, 0, y - y1); wf = Math.max(wf, 1 - step(0, 9, Math.hypot(dx, dy))); }
    const edge = step(0, 14, Math.min(x - b.x0, b.x1 - x, y - b.y0, b.y1 - y));
    const n = (vnoise(x / 36, y / 36, 1) - 0.5) * 3.6 + (vnoise(x / 16, y / 16, 2) - 0.5) * 1.4 + (vnoise(x / 7, y / 7, 3) - 0.5) * 0.3;
    return n * (1 - wf) * edge;
  }
  const raw = new Float32Array(GX * GY);
  for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) raw[j * GX + i] = rawAt(X0 + Math.min(W, i * GS), Y0 + Math.min(D, j * GS));
  /* shelves: a tee, a green, a pad or a pond sits level, at the height the land had at its middle */
  function setShelves(list) {
    mh.set(raw);
    for (const s of list) {
      const h0 = rawAt(s.x, s.y) + (s.dip || 0), R = s.r + 6;
      const i0 = Math.max(0, Math.floor((s.x - R - X0) / GS)), i1 = Math.min(GX - 1, Math.ceil((s.x + R - X0) / GS)), j0 = Math.max(0, Math.floor((s.y - R - Y0) / GS)), j1 = Math.min(GY - 1, Math.ceil((s.y + R - Y0) / GS));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dd = Math.hypot(X0 + i * GS - s.x, Y0 + j * GS - s.y); if (dd < R) { const k = j * GX + i; mh[k] += (h0 - mh[k]) * (1 - step(s.r, R, dd)); } }
    }
  }
  /* H: the height of the ground AS DRAWN, from the mesh's own triangles, so whatever stands on it touches it */
  function H(x, y) {
    const gx = (x - X0) / GS, gy = (y - Y0) / GS;
    if (gx < 0 || gy < 0 || gx >= GX - 1 || gy >= GY - 1) return 0;
    const i = Math.floor(gx), j = Math.floor(gy), tx = gx - i, ty = gy - j, k = j * GX + i;
    const h00 = mh[k], h10 = mh[k + 1], h01 = mh[k + GX], h11 = mh[k + GX + 1];
    return tx >= ty ? h00 + (h10 - h00) * tx + (h11 - h10) * ty : h00 + (h11 - h01) * tx + (h01 - h00) * ty;
  }
  const TW = 2048, S = TW / W, TH = Math.round(D * S);
  const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH;
  const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  /* the grain: a small tile of noise, laid over the surface every four units, so the turf has texture close up */
  const dcv = document.createElement('canvas'); dcv.width = dcv.height = 128;
  { const dg = dcv.getContext('2d'), id = dg.createImageData(128, 128);
    for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) {
      const v = 0.5 + (vnoise(i / 5, j / 5, 9) - 0.5) * 0.55 + (vnoise(i / 2, j / 2, 10) - 0.5) * 0.35 + (hash2(i, j, 11) - 0.5) * 0.25;
      /* the tile wraps: blend it with itself shifted, at the seams */
      const k = (j * 128 + i) * 4, c = Math.max(0, Math.min(255, v * 255));
      id.data[k] = id.data[k + 1] = id.data[k + 2] = c; id.data[k + 3] = 255;
    }
    dg.putImageData(id, 0, 0);
    /* soften the seam: draw the tile over itself offset by half, through a fade */
    const tmp = document.createElement('canvas'); tmp.width = tmp.height = 128; const tg = tmp.getContext('2d'); tg.drawImage(dcv, 0, 0);
    dg.globalAlpha = 0.5; dg.drawImage(tmp, 64, 64); dg.drawImage(tmp, -64, -64); dg.drawImage(tmp, 64, -64); dg.drawImage(tmp, -64, 64); dg.globalAlpha = 1; }
  const grain = new THREE.CanvasTexture(dcv); grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  /* THE BLADES (the owner, 2026-12-05: start the look with the ground). The painted surface is about 8 pixels a unit,
     so close up, where the game is played, the rough was one flat green. This tile is drawn grass: tufts of short
     strokes, dark at the root and light at the tip, with a few pale seed heads. It is laid over the rough every four
     units, only where the surface is green, so paths and paving stay clean. */
  const bcv = document.createElement('canvas'); bcv.width = bcv.height = 256;
  { const bg = bcv.getContext('2d'); bg.fillStyle = 'rgb(128,128,128)'; bg.fillRect(0, 0, 256, 256); bg.lineCap = 'round';
    const wrap = (x, y, fn) => { for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) if (x + ox > -24 && x + ox < 280 && y + oy > -24 && y + oy < 280) fn(x + ox, y + oy); };
    /* soft light and dark drifts under the blades, so no two tufts sit on the same green */
    for (let n = 0; n < 46; n++) { const x = hashN(n * 5 + 401) * 256, y = hashN(n * 5 + 402) * 256, r = 14 + hashN(n * 5 + 403) * 26, lightP = n % 2;
      wrap(x, y, (px, py) => { const gr = bg.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, lightP ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.18)'); gr.addColorStop(1, lightP ? 'rgba(255,255,255,0)' : 'rgba(0,0,0,0)'); bg.fillStyle = gr; bg.fillRect(px - r, py - r, r * 2, r * 2); }); }
    for (let n = 0; n < 300; n++) {
      const x = hashN(n * 7 + 101) * 256, y = hashN(n * 7 + 102) * 256, k = 3 + Math.floor(hashN(n * 7 + 103) * 3), len = 9 + hashN(n * 7 + 104) * 9, tone = hashN(n * 7 + 105);
      wrap(x, y, (px, py) => { for (let b2 = 0; b2 < k; b2++) { const a = (b2 - (k - 1) / 2) * 0.42 + (hashN(n * 13 + b2) - 0.5) * 0.3, tx = px + Math.sin(a) * len, ty = py - Math.cos(a) * len;
        bg.lineWidth = 3.6; bg.strokeStyle = 'rgba(0,0,0,' + (0.2 + tone * 0.16) + ')'; bg.beginPath(); bg.moveTo(px, py); bg.lineTo((px + tx) / 2, (py + ty) / 2); bg.stroke();
        bg.lineWidth = 2.6; bg.strokeStyle = 'rgba(255,255,255,' + (0.2 + tone * 0.22) + ')'; bg.beginPath(); bg.moveTo((px + tx) / 2, (py + ty) / 2); bg.lineTo(tx, ty); bg.stroke(); } });
    }
    for (let n = 0; n < 40; n++) { const x = hashN(n * 3 + 701) * 256, y = hashN(n * 3 + 702) * 256; wrap(x, y, (px, py) => { bg.fillStyle = 'rgba(255,255,255,0.5)'; bg.beginPath(); bg.arc(px, py, 1.5, 0, 6.3); bg.fill(); }); } }
  const blades = new THREE.CanvasTexture(bcv); blades.wrapS = blades.wrapT = THREE.RepeatWrapping; blades.anisotropy = 4;
  /* THE PIXEL PICTURE'S GROUND (render.js sets pix): the country club's turf, a calm colour with small flecks of a lighter
     and a darker green laid on a grid that lines up with the screen, in place of the grain and the drawn blades */
  const pix = { value: 0 };
  const FLECK = '  vec2 fw = vGrain * 4.0, fh = vec2(fw.x - fw.y, fw.x + fw.y) * 0.70710678, fc = floor(fh / vec2(0.172, 0.14));\n'
    + '  float f1 = fract(sin(dot(floor(fc * 0.5), vec2(127.1, 311.7))) * 43758.5453), f2 = fract(sin(dot(fc, vec2(269.5, 183.3))) * 43758.5453);\n'
    + '  float fleck = f1 < 0.13 ? (f2 < 0.5 ? 0.9 : 1.08) : 1.0;\n';
  const groundMat = new THREE.MeshLambertMaterial({ map: tex });
  groundMat.onBeforeCompile = sh => {
    sh.uniforms.grain = { value: grain }; sh.uniforms.blades = { value: blades }; sh.uniforms.pix = pix;
    sh.vertexShader = 'varying vec2 vGrain;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vGrain = (modelMatrix * vec4(transformed, 1.0)).xz * 0.25;');
    sh.fragmentShader = 'uniform sampler2D grain;\nuniform sampler2D blades;\nuniform float pix;\nvarying vec2 vGrain;\n' + sh.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n  float gr = texture2D(grain, vGrain).r * 0.6 + texture2D(grain, vGrain * 0.23).r * 0.4;\n  vec3 plain = diffuseColor.rgb;\n'
      /* how green the surface is here: the rough yes, a path or the plaza no */
      + '  float grassM = smoothstep(0.03, 0.14, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));\n'
      + '  float bl = texture2D(blades, vGrain).r * 0.75 + texture2D(blades, vGrain * 0.37 + 0.31).r * 0.25;\n'
      + '  diffuseColor.rgb *= 0.8 + gr * 0.4;\n  diffuseColor.rgb *= mix(1.0, 0.6 + bl * 0.84, grassM);\n'
      /* drifts of drier, warmer grass, a few units across */
      + '  float dry = smoothstep(0.47, 0.62, texture2D(grain, vGrain * 0.06 + 0.17).r);\n  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.2, 1.06, 0.7), grassM * dry * 0.8);\n'
      /* and drifts of deeper, lusher grass between them */
      + '  float lush = smoothstep(0.5, 0.64, texture2D(grain, vGrain * 0.045 + 0.63).r);\n  diffuseColor.rgb *= mix(1.0, 0.8, grassM * lush * (1.0 - dry));\n'
      + FLECK + '  if (pix > 0.5) diffuseColor.rgb = plain * mix(1.0, fleck * 1.12, grassM);');
  };
  const groundGeo = new THREE.BufferGeometry();
  {
    const pos = new Float32Array(GX * GY * 3), uv = new Float32Array(GX * GY * 2), idx = [];
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
      const x = X0 + Math.min(W, i * GS), y = Y0 + Math.min(D, j * GS), k = j * GX + i;
      pos[k * 3] = x; pos[k * 3 + 2] = -y; uv[k * 2] = (x - X0) / W; uv[k * 2 + 1] = (y - Y0) / D;
      if (i < GX - 1 && j < GY - 1) idx.push(k, k + 1, k + GX + 1, k, k + GX + 1, k + GX);
    }
    groundGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); groundGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); groundGeo.setIndex(idx);
  }
  const ground = new THREE.Mesh(groundGeo, groundMat); ground.frustumCulled = false;
  function lift() {
    const pos = groundGeo.attributes.position.array;
    for (let k = 0, v = 0; k < pos.length; k += 3, v++) pos[k + 1] = mh[v];
    groundGeo.attributes.position.needsUpdate = true; groundGeo.computeVertexNormals();
  }
  setShelves([]); lift();

  /* until the land is painted (after the game is playable) the ground is one even green */
  g.fillStyle = '#5c9f48'; g.fillRect(0, 0, TW, TH);
  /* ---- the rough, painted once, the first time it is needed: soft patches of colour and meadow flowers ---- */
  let base = null;
  function paintBase() {
    base = document.createElement('canvas'); base.width = TW; base.height = TH;
    const lw = TW >> 2, lh = TH >> 2, low = document.createElement('canvas'); low.width = lw; low.height = lh;
    const lg = low.getContext('2d'), id = lg.createImageData(lw, lh), d = id.data;
    /* the rough: a mid green that drifts toward a cooler deep green and a warm dry green in big soft patches */
    /* (the pixel picture's rough is the country club's: three greens close together, so the land reads as one calm lawn) */
    const PX = !!(opts && opts.pixel), deep = PX ? [84, 150, 66] : [70, 142, 58], mid = PX ? [98, 164, 74] : [92, 166, 70], warm = PX ? [112, 166, 78] : [128, 168, 78];
    for (let j = 0; j < lh; j++) for (let i = 0; i < lw; i++) {
      const x = X0 + i / lw * W, y = Y0 + D - j / lh * D;
      const a = vnoise(x / 22, y / 22, 21), w = step(0.55, 0.85, vnoise(x / 30 + 7, y / 30, 22)) * 0.7, f = (vnoise(x / 4, y / 4, 23) - 0.5) * 0.14;
      const k = (j * lw + i) * 4;
      for (let c = 0; c < 3; c++) { let v = deep[c] + (mid[c] - deep[c]) * a; v += (warm[c] - v) * w; d[k + c] = v * (1 + f); }
      d[k + 3] = 255;
    }
    lg.putImageData(id, 0, 0);
    const bg = base.getContext('2d'); bg.imageSmoothingEnabled = true; bg.drawImage(low, 0, 0, TW, TH);
    bg.setTransform(S, 0, 0, -S, -X0 * S, (Y0 + D) * S);
    /* meadow flowers and darker clumps, scattered in drifts */
    const COL = ['rgba(255,255,255,0.75)', 'rgba(255,224,102,0.8)', 'rgba(196,140,255,0.6)', 'rgba(40,90,36,0.35)', 'rgba(40,90,36,0.35)', 'rgba(40,90,36,0.35)'];
    /* the sea bed and the beach, on a property that has a shore: blue water over sand, pale at the edge */
    if (coast) {
      const run = () => { bg.beginPath(); bg.moveTo(coast[0].x, coast[0].y); for (let i = 1; i < coast.length; i++) bg.lineTo(coast[i].x, coast[i].y); };
      bg.lineJoin = 'round'; bg.lineCap = 'round';
      bg.fillStyle = '#2f79ad'; bg.beginPath(); bg.moveTo(coast[0].x, coast[0].y); for (const q of coast) bg.lineTo(q.x, q.y);
      bg.lineTo(X0 + W + 40, coast[coast.length - 1].y); bg.lineTo(X0 + W + 40, Y0 + D + 40); bg.lineTo(coast[0].x, Y0 + D + 40); bg.closePath(); bg.fill();
      const sea = () => { bg.beginPath(); bg.moveTo(coast[0].x, coast[0].y); for (const q of coast) bg.lineTo(q.x, q.y);
        bg.lineTo(X0 + W + 40, coast[coast.length - 1].y); bg.lineTo(X0 + W + 40, Y0 + D + 40); bg.lineTo(coast[0].x, Y0 + D + 40); bg.closePath(); };
      /* the shallows, in the sea only: pale water over the sand, then the deep */
      bg.save(); sea(); bg.clip();
      for (const [w, a, c] of [[30, 0.35, '#7fc4d6'], [19, 0.6, '#cfe3c4']]) { bg.globalAlpha = a; bg.strokeStyle = c; bg.lineWidth = w; run(); bg.stroke(); }
      bg.restore();
      /* the beach: sand that thins into the grass in a soft, uneven edge */
      for (const [w, a, c] of [[17, 0.18, '#ead9a6'], [14.5, 0.35, '#ead9a6'], [12, 1, '#ead9a6'], [4, 0.5, '#f4e8c0']]) { bg.globalAlpha = a; bg.strokeStyle = c; bg.lineWidth = w; run(); bg.stroke(); }
      bg.globalAlpha = 0.55; bg.fillStyle = '#ead9a6';
      for (let n = 0; n < 1400; n++) { const t = hashN(n * 3 + 811) * (coast.length - 1), i = Math.floor(t), f = t - i, a = coast[i], c = coast[i + 1], l = Math.hypot(c.x - a.x, c.y - a.y) || 1, off = 5 + hashN(n * 3 + 812) * 4.5, r = 0.5 + hashN(n * 3 + 813) * 1.3;
        const px = a.x + (c.x - a.x) * f, py = a.y + (c.y - a.y) * f; let ox = (c.y - a.y) / l * off, oy = -(c.x - a.x) / l * off; if (shoreD(px + ox, py + oy) < 0) { ox = -ox; oy = -oy; }
        bg.beginPath(); bg.arc(px + ox, py + oy, r, 0, 6.3); bg.fill(); }
      bg.globalAlpha = 1;
    }
    for (let n = 0; n < 9000; n++) {
      const x = X0 + hashN(n * 3 + 1) * W, y = Y0 + hashN(n * 3 + 2) * D, c = n % COL.length;
      if (c < 3 && vnoise(x / 14, y / 14, 31) < 0.6) continue;     // flowers grow in drifts
      if (coast && shoreD(x, y) < 7) continue;                      // none on the sand or in the sea
      bg.fillStyle = COL[c]; bg.fillRect(x, y, c < 3 ? 0.18 : 0.45, c < 3 ? 0.18 : 0.3);
    }
  }

  /* ---- the painter: everything is drawn in world units ---- */
  const P = {
    begin() { if (!base) paintBase(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(base, 0, 0); g.setTransform(S, 0, 0, -S, -X0 * S, (Y0 + D) * S); g.lineJoin = 'round'; g.lineCap = 'round'; },
    end() { tex.needsUpdate = true; },
    /* a closed smooth outline through points */
    outline(pts) {
      const n = pts.length; g.beginPath();
      g.moveTo((pts[n - 1].x + pts[0].x) / 2, (pts[n - 1].y + pts[0].y) / 2);
      for (let i = 0; i < n; i++) { const a = pts[i], c = pts[(i + 1) % n]; g.quadraticCurveTo(a.x, a.y, (a.x + c.x) / 2, (a.y + c.y) / 2); }
      g.closePath();
    },
    blob(x, y, r, color, seed, wob) { P.outline(blobPts(x, y, r, seed, wob === undefined ? 0.16 : wob, 36)); g.fillStyle = color; g.fill(); },
    /* soft edged: the same shape a little bigger and fainter under it */
    soft(x, y, r, color, seed, wob, feather) { for (let k = 3; k >= 1; k--) { g.globalAlpha = 0.22; P.blob(x, y, r + feather * k / 3, color, seed, wob); } g.globalAlpha = 1; P.blob(x, y, r, color, seed, wob); },
    /* a band along a hole: its outline, wide by half(s) at each point of the smooth centre line */
    band(line, half) {
      const L = [], R = [];
      for (let i = 0; i < line.length; i++) {
        const a = line[Math.max(0, i - 1)], c = line[Math.min(line.length - 1, i + 1)], dx = c.x - a.x, dy = c.y - a.y, l = Math.hypot(dx, dy) || 1, w = half(i / (line.length - 1), i);
        L.push({ x: line[i].x - dy / l * w, y: line[i].y + dx / l * w }); R.push({ x: line[i].x + dy / l * w, y: line[i].y - dx / l * w });
      }
      return L.concat(R.reverse());
    },
    fillPts(pts, color) { P.outline(pts); g.fillStyle = color; g.fill(); },
    path(pts, w, color) { g.beginPath(); g.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y); g.strokeStyle = color; g.lineWidth = w; g.stroke(); },
    shade(x, y, r, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(20,50,20,' + a + ')'); gr.addColorStop(1, 'rgba(20,50,20,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); },
    shadeRect(x, y, w, d, a) { for (let k = 0; k < 4; k++) { const e = k * 0.6; g.fillStyle = 'rgba(20,40,20,' + (a / 4) + ')'; g.beginPath(); g.roundRect(x - w / 2 - e, y - d / 2 - e, w + e * 2, d + e * 2, 1 + e); g.fill(); } },
    rect(x, y, w, d, ang, color, rad) { g.save(); g.translate(x, y); g.rotate(ang); g.beginPath(); g.roundRect(-w / 2, -d / 2, w, d, rad || 0.4); g.fillStyle = color; g.fill(); g.restore(); },
    clip(pts) { g.save(); P.outline(pts); g.clip(); },
    unclip() { g.restore(); },
    get g() { return g; }
  };

  /* ---- natural things: trees, bushes and rocks in one mesh, smooth shaded ---- */
  const ICO = [0, 1, 2].map(d => new THREE.IcosahedronGeometry(1, d).attributes.position.array);
  class Organic {
    constructor() { this.p = []; this.n = []; this.c = []; }
    /* a lumpy ball: unit icosahedron points pushed out by noise, coloured darker underneath */
    lump(cx, cy, cz, rx, ry, rz, color, seed, detail, wob, light) {
      const v = ICO[detail], col = new THREE.Color(color), out = new THREE.Color();
      for (let i = 0; i < v.length; i += 3) {
        const ux = v[i], uy = v[i + 1], uz = v[i + 2];
        const k = 1 + wob * (Math.sin(ux * 3.1 + seed) * Math.cos(uz * 2.7 + seed * 1.3) * 0.7 + Math.sin(uy * 4.3 + seed * 0.7) * 0.3);
        this.p.push(cx + ux * rx * k, cy + uy * ry * k, cz + uz * rz * k);
        const nl = Math.hypot(ux / rx, uy / ry, uz / rz); this.n.push(ux / rx / nl, uy / ry / nl, uz / rz / nl);
        const sh = (light === undefined ? 0.62 : light) + (1 - (light === undefined ? 0.62 : light)) * (uy * 0.5 + 0.5);
        out.copy(col).multiplyScalar(sh); this.c.push(out.r, out.g, out.b);
      }
    }
    /* a tapered cone or column, round, n sides */
    cone(x, y0, z, r0, r1, h, color, n, seed) {
      const col = new THREE.Color(color), lo = col.clone().multiplyScalar(0.7), sl = (r0 - r1) / h;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2, c2 = (i + 1) / n * Math.PI * 2, j0 = 1 + (hashN(seed + i) - 0.5) * 0.25, j1 = 1 + (hashN(seed + (i + 1) % n) - 0.5) * 0.25;
        const A = [x + Math.cos(a) * r0 * j0, y0, z + Math.sin(a) * r0 * j0], B2 = [x + Math.cos(c2) * r0 * j1, y0, z + Math.sin(c2) * r0 * j1];
        const Ct = [x + Math.cos(c2) * r1 * j1, y0 + h, z + Math.sin(c2) * r1 * j1], Dt = [x + Math.cos(a) * r1 * j0, y0 + h, z + Math.sin(a) * r1 * j0];
        const na = [Math.cos(a), sl, Math.sin(a)], nb = [Math.cos(c2), sl, Math.sin(c2)];
        for (const [p, nn, cc] of [[A, na, lo], [B2, nb, lo], [Ct, nb, col], [A, na, lo], [Ct, nb, col], [Dt, na, col]]) { this.p.push(p[0], p[1], p[2]); const l = Math.hypot(nn[0], nn[1], nn[2]); this.n.push(nn[0] / l, nn[1] / l, nn[2] / l); this.c.push(cc.r, cc.g, cc.b); }
      }
      if (r1 > 0.3) this.lump(x, y0 + h, z, r1, r1 * 0.3, r1, color, seed, 0, 0, 0.9);
    }
    mesh(material) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      return new THREE.Mesh(geo, material);
    }
    tiles(material) { return tiled(THREE, this.p, this.n, this.c, material); }
  }
  const LEAVES = [0x3f8a3c, 0x4c9a40, 0x5a9e3a, 0x3d7d44, 0x6a9a36, 0x4f8f4a], PINE = [0x2c6a45, 0x2f7547, 0x356f4a], BARK = 0x6e5139;
  /* A TREE: a trunk with a lean, and a crown of three or four lumps of leaves; one in three a pine. Stands on the land at its foot. */
  function tree(O, x, y, i, scale, far) {
    const k = (0.85 + hashN(i) * 0.55) * (scale || 1), h0 = H(x, y), z = -y, lean = (hashN(i + 3) - 0.5) * 0.4;
    if (i % 3 === 0) {
      const c = PINE[i % PINE.length];
      O.cone(x, h0, z, 0.22 * k, 0.14 * k, 1.1 * k, BARK, 5, i);
      O.cone(x, h0 + 0.9 * k, z, 1.6 * k, 0.15, 1.7 * k, c, 8, i + 1); O.cone(x, h0 + 1.9 * k, z, 1.25 * k, 0.12, 1.6 * k, c, 8, i + 2); O.cone(x, h0 + 2.9 * k, z, 0.85 * k, 0, 1.5 * k, c, 7, i + 3);
      return;
    }
    const c = LEAVES[i % LEAVES.length], tx = x + lean * k, tz = z;
    O.cone(x, h0, z, 0.3 * k, 0.18 * k, 1.9 * k, BARK, 6, i);
    O.lump(tx, h0 + 2.7 * k, tz, 1.55 * k, 1.25 * k, 1.55 * k, c, i, far ? 0 : 1, 0.16, 0.55);
    const n = far ? 2 : 2 + (i % 2);
    for (let m = 0; m < n; m++) {
      const a = hashN(i * 7 + m) * 6.28, r = (0.75 + hashN(i * 5 + m) * 0.45) * k, d = 0.95 * k;
      O.lump(tx + Math.cos(a) * d, h0 + (2.2 + hashN(i + m * 3) * 1.1) * k, tz + Math.sin(a) * d, r * 1.05, r * 0.9, r * 1.05, LEAVES[(i + m + 1) % LEAVES.length], i + m * 11, 0, 0.12, 0.58);
    }
  }
  function bush(O, x, y, i, r) { const h0 = H(x, y), c = LEAVES[(i + 2) % LEAVES.length]; O.lump(x, h0 + r * 0.55, -y, r, r * 0.75, r, c, i, 0, 0.2, 0.5); if (i % 2) O.lump(x + r * 0.7, h0 + r * 0.4, -y - r * 0.3, r * 0.65, r * 0.55, r * 0.65, c, i + 5, 0, 0.15, 0.55); }
  const STONE = [0x9a978d, 0x8b8a83, 0xa8a294];
  function rock(O, x, y, i, r, fine) { const h0 = H(x, y); O.lump(x, h0 + r * 0.15, -y, r, r * (0.45 + hashN(i) * 0.25), r * (0.75 + hashN(i + 1) * 0.35), STONE[i % 3], i, fine ? 1 : 0, 0.22, 0.55); }

  /* TURF: the crisp things on the ground (fairways, greens, tees, sand, water, paths) as real triangles that follow
     the hills, coloured per vertex, with the same grain as the land. `lift` stacks one layer over another. */
  class Turf {
    constructor() { this.p = []; this.c = []; }
    v(x, y, lift, col) { this.p.push(x, H(x, y) + lift, -y); this.c.push(col.r, col.g, col.b); }
    tri(a, b2, c, lift, ca, cb, cc) { this.v(a.x, a.y, lift, ca); this.v(b2.x, b2.y, lift, cb || ca); this.v(c.x, c.y, lift, cc || ca); }
    /* a band along a smooth line, five points across so it follows the ground, with round ends; colorAt(i) colours the
       stretch after point i */
    band(line, half, lift, colorAt, narrow) {
      const n = line.length, X = narrow ? [-1, 0, 1] : [-1, -0.5, 0, 0.5, 1], row = [];
      for (let i = 0; i < n; i++) {
        const a = line[Math.max(0, i - 1)], c = line[Math.min(n - 1, i + 1)], dx = c.x - a.x, dy = c.y - a.y, l = Math.hypot(dx, dy) || 1, w = half(i / (n - 1), i);
        row.push(X.map(f => ({ x: line[i].x - dy / l * w * f, y: line[i].y + dx / l * w * f })));
      }
      for (let i = 0; i < n - 1; i++) { const col = colorAt(i); for (let k = 0; k < X.length - 1; k++) { this.tri(row[i][k], row[i][k + 1], row[i + 1][k + 1], lift, col); this.tri(row[i][k], row[i + 1][k + 1], row[i + 1][k], lift, col); } }
      for (const [k, dir] of [[0, -1], [n - 1, 1]]) {
        const p0 = line[k], q = line[k + (dir < 0 ? 1 : -1)], ang = Math.atan2(p0.y - q.y, p0.x - q.x), w = Math.hypot(row[k][0].x - p0.x, row[k][0].y - p0.y), col = colorAt(dir < 0 ? 0 : n - 2);
        const arc = [];
        for (let s2 = 0; s2 <= 8; s2++) { const a = ang + Math.PI / 2 - s2 / 8 * Math.PI; arc.push(Math.cos(a), Math.sin(a)); }
        this.rings(p0.x, p0.y, arc, w, lift, col, col, false);
      }
    }
    /* filled from the middle in rings, so it follows the ground: dirs are unit directions (x, y pairs), r the reach
       along each (a number, or an array per direction) */
    rings(cx, cy, dirs, r, lift, cIn, cOut, closed) {
      const m = dirs.length / 2, R = [0, 0.6, 1], c0 = new THREE.Color(), c1 = new THREE.Color();
      for (let q = 0; q < R.length - 1; q++) {
        c0.copy(cIn).lerp(cOut, R[q]); c1.copy(cIn).lerp(cOut, R[q + 1]);
        const ca = c0.clone(), cb = c1.clone();
        for (let i = 0; i < (closed ? m : m - 1); i++) {
          const j = (i + 1) % m, ri = Array.isArray(r) ? r[i] : r, rj = Array.isArray(r) ? r[j] : r;
          const a0 = { x: cx + dirs[i * 2] * ri * R[q], y: cy + dirs[i * 2 + 1] * ri * R[q] }, b0 = { x: cx + dirs[j * 2] * rj * R[q], y: cy + dirs[j * 2 + 1] * rj * R[q] };
          const a1 = { x: cx + dirs[i * 2] * ri * R[q + 1], y: cy + dirs[i * 2 + 1] * ri * R[q + 1] }, b1 = { x: cx + dirs[j * 2] * rj * R[q + 1], y: cy + dirs[j * 2 + 1] * rj * R[q + 1] };
          if (q === 0) this.tri(a0, a1, b1, lift, ca, cb, cb);
          else { this.tri(a0, a1, b1, lift, ca, cb, cb); this.tri(a0, b1, b0, lift, ca, cb, ca); }
        }
      }
    }
    /* an outline filled from (cx, cy): cIn at the middle, cOut at the edge */
    fan(pts, cx, cy, lift, cIn, cOut) {
      const dirs = [], r = [];
      for (const p of pts) { const dx = p.x - cx, dy = p.y - cy, l = Math.hypot(dx, dy) || 1e-6; dirs.push(dx / l, dy / l); r.push(l); }
      this.rings(cx, cy, dirs, r, lift, cIn, cOut || cIn, true);
    }
    rect(x, y, w, d, ang, lift, col) { const ca = Math.cos(ang), sa = Math.sin(ang), at = (u, v) => ({ x: x + u * ca - v * sa, y: y + u * sa + v * ca }); const a = at(-w / 2, -d / 2), b2 = at(w / 2, -d / 2), c = at(w / 2, d / 2), e = at(-w / 2, d / 2); this.tri(a, b2, c, lift, col); this.tri(a, c, e, lift, col); }
    mesh(material) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); geo.computeVertexNormals(); return new THREE.Mesh(geo, material); }
    tiles(material) { return tiled(THREE, this.p, null, this.c, material); }
  }
  /* the turf has the land's grain too, and sits just over it without fighting it for depth */
  const turfMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  /* (no map here, so the grain goes in after the vertex colour) */
  turfMat.onBeforeCompile = sh => {
    sh.uniforms.grain = { value: grain }; sh.uniforms.pix = pix;
    sh.vertexShader = 'varying vec2 vGrain;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vGrain = (modelMatrix * vec4(transformed, 1.0)).xz * 0.25;');
    sh.fragmentShader = 'uniform sampler2D grain;\nuniform float pix;\nvarying vec2 vGrain;\n' + sh.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n  float gr = texture2D(grain, vGrain).r * 0.6 + texture2D(grain, vGrain * 0.23).r * 0.4;\n' + FLECK
      + '  diffuseColor.rgb *= pix > 0.5 ? mix(1.0, fleck * 1.1, step(0.04, diffuseColor.g - max(diffuseColor.r, diffuseColor.b))) : 0.84 + gr * 0.32;');
  };

  return { H, setShelves, lift, ground, pix, P, Organic, Turf, turfMat, tree, bush, rock, spline, blobPts, hash: hashN, noise: vnoise, bounds: { X0, Y0, W, D }, shoreD, coast };
}
