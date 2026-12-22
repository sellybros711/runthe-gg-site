/* Run The Pub: the room and everything placed in it, built from a layout.
 *
 * Drawing only. buildRoom() makes the shell (floor, walls, the bar, the back
 * bar, the stations, stools, pendants, the neon, the door and the patio) in
 * the layout's styles; buildDecor() bakes every placed piece into three
 * meshes (matte, shiny and glowing), so a room full of decor is still a
 * handful of draw calls. Both are rebuilt when the layout changes, which only
 * happens after hours. Metal is chrome, the bar top and the vinyl are lacquered and the bottles are glass, and
 * all of it reflects the studio in look.js, the light the brand mark was rendered in.
 *
 * Coordinates: the sim's x (west to east) and y (south to north) on the
 * floor; three's X = x - 4, Z = 7 - y, Y up. */
import * as THREE from '/assets/vendor/three-0.180.0/three.module.min.js';
import { cellsOf } from './map.js?v=23';
import { chrome, lacquer, handleGeometry, pixelSurface } from './look.js?v=4';

/* THE WORLD'S SCALE (the owner, 2026-12-08: "make the scale of everything smaller so we can fit more into the scene and
   also space it out more", then "make people smaller and make sure everything is scaled properly"). The room keeps its
   floor plan, and everything standing in it is K of its old size: people, furniture, the bar's height, the walls. The
   renderer draws the whole world inside one group scaled by K, and W and Zof place things in that group so a spot on
   the floor stays where the sim has it. So a height or a mesh's own size is scaled for free. A length along the floor
   that passes through W and Zof is NOT scaled: that is right for the bar and the walls, and a thing that stands on its
   own (a table, a chair, a door) is drawn around a pivot (`Batch.at`) so it shrinks toward its own middle. */
export const K = 0.8;
export const W = (x) => (x - 4) / K, Zof = (y) => (7 - y) / K;
const TAU = Math.PI * 2;

export const LOOK = {
  bartop: { walnut: [0x3a1f12, 0], oak: [0x9a6a3a, 0], zinc: [0x9aa4a8, 0.8], marble: [0xe8e4dc, 0.1], copper: [0xb8673a, 0.85] },
  stools: { red: 0xa8262b, black: 0x1c1c1c, green: 0x1f6b3a, blue: 0x24508f, leopard: 0xc99a4f },
  neon: { amber: 0xffa040, pink: 0xff3d8b, blue: 0x3db8ff, green: 0x3dff8b, gold: 0xffc83d, rainbow: 0xff3d8b },
  lamps: { green: 0x1e3a2a, copper: 0xb8673a, red: 0x8a1f1f, milk: 0xf2efe6 },
};

/* ---------------------------------------------------------------- a vertex coloured batch */
export class Batch {
  constructor() { this.p = []; this.c = []; this.k = new THREE.Color(); this.pv = null; this.tg = []; this.cur = null; }
  /* what follows belongs to one piece of the pub (`CONFIG.upgrade.pieces`); no argument ends it. `part` keeps only
     the triangles a test passes, so the room can be built without one piece, or one piece built alone. */
  tag(t) { this.cur = t || null; return this; }
  part(keep) { const b = new Batch(); for (let i = 0; i < this.tg.length; i++) if (keep(this.tg[i])) { for (let k = i * 9; k < i * 9 + 9; k++) { b.p.push(this.p[k]); b.c.push(this.c[k]); } b.tg.push(this.tg[i]); } return b; }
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
  /* a box hung on a wall: u along the wall from `at`, v up, d out from the wall face */
  wall(map, wall, at, u0, u1, v0, v1, d0, d1, col) {
    u0 *= K; u1 *= K; d0 *= K; d1 *= K;   // a piece on the wall shrinks toward its own middle
    if (wall === 'b') this.box(at + u0, at + u1, 14.18 - d1, 14.18 - d0, v0, v1, col);
    else this.box(map.w + 0.18 - d1, map.w + 0.18 - d0, at + u0, at + u1, v0, v1, col);
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  }
}

/* SEVERAL SHAPES IN ONE MESH, so a row of taps or lamps is one draw call and not one a piece. `list` is
   [[geometry, matrix], ...]. A normal is turned but not made one long again: the card would not have done it either, so
   the shading comes out the same as when each shape was a mesh of its own. */
export function fuse(list) {
  const p = [], n = [], uv = [], ix = [], v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const [geo, m] of list) {
    const a = geo.attributes, base = p.length / 3; nm.getNormalMatrix(m);
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(m); p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(a.normal, i).applyMatrix3(nm); n.push(v.x, v.y, v.z);
      uv.push(a.uv.getX(i), a.uv.getY(i));
    }
    for (let i = 0; i < geo.index.count; i++) ix.push(base + geo.index.getX(i));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  return g;
}
/* where a shape goes: its place, its turn and its size, as a mesh would have them */
const spot = new THREE.Object3D();
export const placed = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { spot.position.set(x, y, z); spot.rotation.set(rx, ry, rz); spot.scale.set(sx, sy, sz); spot.updateMatrix(); return spot.matrix.clone(); };
/* a signboard: a plain edge and a painted front and back, in two draw calls (a box asks for one a side) */
function boardGeometry(w, h, d) { const g = new THREE.BoxGeometry(w, h, d); g.clearGroups(); g.addGroup(0, 24, 0); g.addGroup(24, 12, 1); return g; }

/* A TAP on the bar: a chrome column and arm, a nozzle over the drip line, and a lacquered handle in the drink's
   colour with a gold band. Used for the two starting taps and the third. */
const tapParts = { col: new THREE.CylinderGeometry(0.045, 0.055, 0.4, 20), arm: new THREE.CylinderGeometry(0.03, 0.03, 0.15, 16), noz: new THREE.CylinderGeometry(0.022, 0.028, 0.08, 16), collar: new THREE.CylinderGeometry(0.04, 0.045, 0.05, 20), band: new THREE.TorusGeometry(0.043, 0.008, 8, 24), handle: handleGeometry() };
const gold = new THREE.MeshStandardMaterial({ color: 0xffb43d, metalness: 0.7, roughness: 0.25 });
const tapMetal = { dull: new THREE.MeshStandardMaterial({ color: 0x7c8286, metalness: 0.6, roughness: 0.62 }), brass: new THREE.MeshStandardMaterial({ color: 0xc99a4a, metalness: 0.9, roughness: 0.22 }), gold: new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 0.95, roughness: 0.16 }) };
/* how tall a tap stands at a level: the towers grow twice on the way up */
export const tapRise = (lv) => lv >= 8 ? 1.35 : lv >= 4 ? 1.18 : 1;
export const tapTower = (x, y, color, chromeMat, lv = 2) => tapRow([[x, y, color]], chromeMat, lv);
/* a few towers at once, [[x, y, colour], ...]: all their metal is one mesh and all their bands another, and each handle is
   its own, for its own colour */
export function tapRow(taps, chromeMat, lv = 2) {
  const g = new THREE.Group(), rise = tapRise(lv), metal = [], bands = [];
  chromeMat = lv >= 10 ? tapMetal.gold : lv >= 6 ? tapMetal.brass : lv >= 2 ? chromeMat : tapMetal.dull;
  const H = (py) => py > 1.56 ? 1.1 + 0.47 * rise + (py - 1.57) : 1.1 + (py - 1.1) * rise;
  const put = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); };
  for (const [x, y, color] of taps) {
    const X = W(x), Z = Zof(y);
    metal.push([tapParts.col, placed(X + 0.17, H(1.3), Z, 0, 0, 0, 1, rise, 1)], [tapParts.arm, placed(X + 0.1, H(1.5), Z, 0, 0, Math.PI / 2)],
      [tapParts.noz, placed(X + 0.035, H(1.46), Z)], [tapParts.collar, placed(X + 0.06, H(1.545), Z)]);
    put(fuse([[tapParts.handle, placed(X + 0.06, H(1.57), Z, 0, 0, 0, 0.32, 0.3, 0.32)]]), lacquer({ color }));
    bands.push([tapParts.band, placed(X + 0.06, H(1.57 + 0.3 * 0.88), Z, Math.PI / 2)]);
  }
  put(fuse(metal), chromeMat); put(fuse(bands), gold);
  return g;
}

export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  /* PIXEL ART (the owner, 2026-12-07: "Yes pixel"): every painted surface in the room (floor, walls, signs) is
     shrunk to big pixels in a short palette and shown with hard edges, to match the people. Lettering (512 wide
     and up) keeps more pixels so it still reads; tiny swatches are left alone. */
  const K = w >= 512 ? 2 : w >= 128 ? 4 : 0;
  if (K) {
    const sw = Math.max(1, w / K | 0), sh = Math.max(1, h / K | 0), sm = document.createElement('canvas'); sm.width = sw; sm.height = sh;
    const sg = sm.getContext('2d'); sg.imageSmoothingEnabled = true; sg.drawImage(c, 0, 0, sw, sh);
    const d = sg.getImageData(0, 0, sw, sh), q = 20;
    for (let i = 0; i < d.data.length; i += 4) for (let k = 0; k < 3; k++) d.data[i + k] = Math.min(255, Math.round(d.data[i + k] / q) * q);
    sg.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(sm); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
/* A small seeded generator for texture grain, so a style looks the same every time it is drawn. */
function grain(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------------------------------------------------------------- surface textures */
const FLOORS = {
  /* worn old planks: long boards of uneven tone, staggered seams, grain, a knot here and there, nail heads */
  oldwood: (g, w, h, r) => {
    const rowH = 32;
    for (let y = 0; y < h; y += rowH) {
      let x = -r() * 120;
      while (x < w) {
        const len = 90 + r() * 150, hue = 24 + r() * 8, sat = 30 + r() * 14, lit = 20 + r() * 11;
        g.fillStyle = 'hsl(' + hue + ',' + sat + '%,' + lit + '%)'; g.fillRect(x, y, len, rowH - 1);
        for (let k = 0; k < 7; k++) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '25,12,4' : '255,215,160') + ',' + (0.05 + r() * 0.08) + ')'; const gy = y + 2 + r() * (rowH - 5); g.fillRect(x, gy, len, 1 + (r() < 0.3 ? 1 : 0)); }
        if (r() < 0.35) { const kx = x + 20 + r() * (len - 40), ky = y + 6 + r() * (rowH - 12); g.fillStyle = 'rgba(30,14,5,.55)'; g.beginPath(); g.ellipse(kx, ky, 4 + r() * 4, 2 + r() * 2, 0, 0, TAU); g.fill(); }
        g.fillStyle = 'rgba(15,7,2,.7)'; g.fillRect(x + len - 1, y, 2, rowH - 1);
        g.fillStyle = 'rgba(20,10,4,.55)'; g.fillRect(x + 6, y + 6, 2, 2); g.fillRect(x + 6, y + rowH - 9, 2, 2);
        x += len + 1;
      }
      g.fillStyle = 'rgba(10,5,2,.75)'; g.fillRect(0, y + rowH - 1, w, 1);
    }
    scuff(g, w, h, r, 160);
  },
  checker: (g, w, h, r) => { const n = 4, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? '#43201b' : '#9c8a6c'; g.fillRect(i * s, j * s, s, s); } scuff(g, w, h, r, 220); },
  taxi: (g, w, h, r) => { const n = 4, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? '#1b1b1b' : '#e8b51f'; g.fillRect(i * s, j * s, s, s); } scuff(g, w, h, r, 160); },
  tile: (g, w, h, r) => { const n = 8, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? '#1c1c1c' : '#d8d4c8'; g.fillRect(i * s, j * s, s, s); } scuff(g, w, h, r, 120); },
  planks: (g, w, h, r) => { for (let y = 0; y < h; y += 16) { g.fillStyle = 'hsl(28,' + (38 + r() * 12) + '%,' + (24 + r() * 10) + '%)'; g.fillRect(0, y, w, 15); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y + 15, w, 1); g.fillRect(r() * w, y, 1, 15); } scuff(g, w, h, r, 100); },
  concrete: (g, w, h, r) => { g.fillStyle = '#5d5a55'; g.fillRect(0, 0, w, h); for (let k = 0; k < 900; k++) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '0,0,0' : '255,255,255') + ',' + r() * 0.06 + ')'; g.fillRect(r() * w, r() * h, 2 + r() * 6, 2 + r() * 6); } g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, h / 2, w, 1); g.fillRect(w / 2, 0, 1, h); },
  terrazzo: (g, w, h, r) => { g.fillStyle = '#d9cfc0'; g.fillRect(0, 0, w, h); const cs = ['#b5543a', '#3a6a5a', '#e0b050', '#2a2a2a', '#8a8a8a']; for (let k = 0; k < 700; k++) { g.fillStyle = cs[k % 5]; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 3, 0, TAU); g.fill(); } },
};
function scuff(g, w, h, r, n) { for (let k = 0; k < n; k++) { g.fillStyle = 'rgba(40,20,10,' + (0.04 + r() * 0.08) + ')'; g.fillRect(r() * w, r() * h, 2 + r() * 16, 1 + r() * 3); } }
const WALLS = {
  brick: (g, w, h, r) => { g.fillStyle = '#3b231c'; g.fillRect(0, 0, w, h); const bw = 32, bh = 14; for (let y = 0; y < h / bh; y++) for (let c = -1; c < w / bw + 1; c++) { const x = c * bw + (y % 2) * bw / 2; g.fillStyle = 'hsl(' + (10 + r() * 10) + ',45%,' + (25 + r() * 10) + '%)'; g.fillRect(x + 1.5, y * bh + 1.5, bw - 3, bh - 3); } },
  wood: (g, w, h, r) => { for (let x = 0; x < w; x += 20) { g.fillStyle = 'hsl(22,' + (40 + r() * 10) + '%,' + (14 + r() * 6) + '%)'; g.fillRect(x, 0, 19, h); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x + 19, 0, 1, h); } },
  tin: (g, w, h, r) => { g.fillStyle = '#8f8a80'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { g.strokeStyle = 'rgba(255,255,255,.35)'; g.strokeRect(x + 4, y + 4, 24, 24); g.strokeStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.arc(x + 16, y + 16, 7, 0, TAU); g.stroke(); } },
  damask: (g, w, h, r) => { g.fillStyle = '#5a1418'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(220,150,90,.22)'; for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 * 16; x < w; x += 32) { g.beginPath(); g.ellipse(x + 8, y + 16, 5, 11, 0, 0, TAU); g.fill(); } },
  chalk: (g, w, h, r) => { g.fillStyle = '#26302b'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.25)'; for (let k = 0; k < 24; k++) { g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.lineTo(x + 10 + r() * 30, y + (r() - 0.5) * 6); g.stroke(); } },
  gold: (g, w, h, r) => { g.fillStyle = '#b8902f'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { g.fillStyle = 'hsla(44,' + (60 + r() * 20) + '%,' + (45 + r() * 20) + '%,.7)'; g.fillRect(x, y, 15, 15); } },
};
const texCache = new Map();
function surfTex(kind, id, repeat) {
  const key = kind + ':' + id + ':' + repeat.join('x');
  if (texCache.has(key)) return texCache.get(key);
  const fn = (kind === 'floor' ? FLOORS : WALLS)[id] || (kind === 'floor' ? FLOORS.oldwood : WALLS.brick);
  const t = canvasTex(256, kind === 'floor' ? 256 : 128, (g, w, h) => fn(g, w, h, grain(id.length * 977 + kind.length)), repeat);
  texCache.set(key, t);
  return t;
}
/* a square of a floor or a wall on its own, for its picture in the shop (`snap.js`): the paint the room wears */
export const patch = (kind, id, m = kind === 'floor' ? 2 : 3) => new THREE.Mesh(new THREE.PlaneGeometry(m, m), new THREE.MeshBasicMaterial({ map: surfTex(kind, id, kind === 'floor' ? [m / 2, m / 2] : [m / 2, m / 1.7]) }));
/* the street outside paints its walls with the pub's own bricks (`street.js`) */
export const paintWall = (g, w, h, id, seed) => (WALLS[id] || WALLS.brick)(g, w, h, grain(seed || 977));
export const glowTex = canvasTex(64, 64, (g) => {
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
});
export function glow(color, size, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.set(size, size, 1); return s;
}
const leopardTex = canvasTex(128, 128, (g, w, h) => { const r = grain(7); g.fillStyle = '#c99a4f'; g.fillRect(0, 0, w, h); for (let k = 0; k < 40; k++) { const x = r() * w, y = r() * h; g.fillStyle = '#3a2412'; g.beginPath(); g.ellipse(x, y, 6, 4, r() * 3, 0, TAU); g.fill(); g.fillStyle = '#8a5a2a'; g.beginPath(); g.ellipse(x, y, 3, 2, 0, 0, TAU); g.fill(); } });

/* ---------------------------------------------------------------- the shell */
/* `opt` is for the upgrade moment (`render.js` `leveled`): `skip` builds the room without one piece, `only` returns that
   piece alone, and `lv` overrides a piece's level, so the old one can stand in the room while the new one is on its way. */
export function buildRoom(map, layout, cfg, opt = {}) {
  const group = new THREE.Group();
  const lvOf = (id) => opt.lv && opt.lv[id] != null ? opt.lv[id] : Math.max(1, (layout.lv && layout.lv[id]) | 0);
  const keep = (t) => opt.only ? t === opt.only : !(opt.skip && t === opt.skip);
  const BR = 0xc99a4a, GD = 0xffc83d, dim = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
  /* a texture painted for this one build (a sign): the renderer frees it with the room */
  const temp = (t) => { t.userData.temp = true; return t; };
  const padd = (id, ...os) => { for (const o of os) { o.userData.piece = id; group.add(o); } return os[0]; };
  const st = layout.styles, W8 = map.w;
  const flat = pixelSurface(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.66, metalness: 0.05 }));
  const shiny = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.14, metalness: 0.95 });
  const varnish = pixelSurface(lacquer({ vertexColors: true, roughness: 0.42 }));
  const bottleGlass = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.9 });
  const chromeMat = chrome();
  const out = { group, mats: [flat, shiny, varnish, bottleGlass, chromeMat] };

  /* the floor, the patio's pavers */
  /* the floor: dull and scuffed, then clean, polished, skirting boards, a runner at the door, a dark border, a brass line
     in it, a runner along the bar, a medallion, and gold in the border */
  const lf = lvOf('floor');
  const fw = W8 + 0.4, floor = new THREE.Mesh(new THREE.PlaneGeometry(fw, 14.4), new THREE.MeshStandardMaterial({ map: surfTex('floor', st.floor, [fw / 2 / K, 7.2 / K]), color: lf >= 2 ? 0xffffff : 0x9c9288, roughness: lf >= 3 ? 0.24 : lf >= 2 ? 0.38 : 0.72, metalness: 0.05 }));
  floor.scale.set(1 / K, 1 / K, 1); floor.rotation.x = -Math.PI / 2; floor.position.set(W(fw / 2), 0, Zof(7)); floor.receiveShadow = true; padd('floor', floor);
  /* the sidewalk in front of the door, below the cutaway south wall */
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(fw + (map.patio ? 4.8 : 0), 2.4), new THREE.MeshStandardMaterial({ color: 0x3a3836, roughness: 0.95 }));
  walk.scale.set(1 / K, 1 / K, 1); walk.rotation.x = -Math.PI / 2; walk.position.set(W((fw + (map.patio ? 4.8 : 0)) / 2), -0.01, Zof(-1.2)); group.add(walk);
  const wallH = 3.4, wt = surfTex('walls', st.walls, [Math.max(2, fw / 2) / K, 2]);
  const wallMat = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.9 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(fw, wallH), wallMat); back.scale.x = 1 / K; back.position.set(W(fw / 2), wallH / 2, Zof(14.2)); back.receiveShadow = true; group.add(back);
  const sideTex = surfTex('walls', st.walls, [6 / K, 2]);
  const sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.9 });
  const lit = [], unlit = [[new THREE.PlaneGeometry(14.4, wallH), placed(W(-0.2), wallH / 2, Zof(7), 0, Math.PI / 2, 0, 1 / K)]];   // the pieces that take a shadow, and those that do not
  /* the east wall, with a wide opening to the patio when there is one */
  const eastPart = (y0, y1) => lit.push([new THREE.PlaneGeometry(y1 - y0, wallH), placed(W(W8 + 0.2), wallH / 2, Zof((y0 + y1) / 2), 0, -Math.PI / 2, 0, 1 / K)]);
  if (map.patio) { eastPart(-0.2, 6.2); eastPart(9.8, 14.2); unlit.push([new THREE.PlaneGeometry(3.6, 0.7), placed(W(W8 + 0.2), wallH - 0.35, Zof(8), 0, -Math.PI / 2, 0, 1 / K)]); }
  else eastPart(-0.2, 14.2);
  { const a = new THREE.Mesh(fuse(unlit), sideMat), b = new THREE.Mesh(fuse(lit), sideMat); b.receiveShadow = true; group.add(a, b); }

  const B = new Batch(), M = new Batch(), G = new Batch(), T = new Batch(), Bt = new Batch();
  const cn = map.counter, S = map.stations;
  const [topCol, topMetal] = LOOK.bartop[st.bartop] || LOOK.bartop.walnut;
  /* the bar: a wooden front, a top that overhangs, a brass foot rail, the south end wrapping to the wall */
  B.box(cn.x0, cn.x1, cn.y0, cn.y1, 0, 1.02, 0x6b3f22);
  const topBatch = topMetal > 0.5 ? M : T;
  /* EVERY LEVEL IS SEEN (`CONFIG.upgrade`): each of a piece's ten levels adds one thing you can point at, and keeps the rest.
     The bar top: a scuffed narrow board, then the full top, a brass edge, an apron under the lip, panels on the front, an
     arm rail, an inlay, corbels, a glow under the lip, and at the top all of its metal turns to gold. */
  const lb = lvOf('bartop'), btrim = lb >= 10 ? GD : BR;
  topBatch.tag('bartop').box(cn.x0 - 0.08, cn.x1 + (lb >= 2 ? 0.18 : 0.06), cn.y0 - 0.12, cn.y1 + 0.12, 1.02, 1.1, lb >= 2 ? topCol : dim(topCol, 0.6)); topBatch.tag();
  B.tag('bartop'); M.tag('bartop'); G.tag('bartop');
  if (lb >= 3) M.box(cn.x1 + 0.18, cn.x1 + 0.2, cn.y0 - 0.12, cn.y1 + 0.12, 1.03, 1.09, btrim);
  if (lb >= 4) B.box(cn.x1, cn.x1 + 0.16, cn.y0 - 0.1, cn.y1 + 0.1, 0.95, 1.02, 0x4a2a18);
  if (lb >= 5) for (let y = cn.y0 + 0.5; y + 0.62 < cn.y1; y += 0.8) B.box(cn.x1 + 0.02, cn.x1 + 0.04, y, y + 0.62, 0.32, 0.86, 0x7d4a28);
  if (lb >= 6) B.box(cn.x1 + 0.1, cn.x1 + 0.2, cn.y0 - 0.12, cn.y1 + 0.12, 1.1, 1.14, 0x2e1a10);
  if (lb >= 7) (lb >= 10 ? M : B).box(cn.x1 - 0.14, cn.x1 - 0.09, cn.y0 + 0.1, cn.y1 - 0.1, 1.1, 1.104, lb >= 10 ? GD : 0x9a6a36);
  if (lb >= 8) for (let y = cn.y0 + 0.4; y < cn.y1; y += 1.6) { B.box(cn.x1 + 0.02, cn.x1 + 0.1, y - 0.03, y + 0.07, 0.08, 0.92, 0x3a2014); M.box(cn.x1 + 0.02, cn.x1 + 0.12, y - 0.04, y + 0.08, 0.88, 0.93, btrim); }
  if (lb >= 9) G.box(cn.x1 + 0.02, cn.x1 + 0.05, cn.y0, cn.y1, 0.925, 0.945, 0xffc070);
  B.tag(); M.tag(); G.tag();
  for (let y = cn.y0 + 0.4; y < cn.y1; y += 0.8) B.box(cn.x1 - 0.02, cn.x1 + 0.02, y, y + 0.04, 0.1, 1.0, 0x5e3a22);
  M.box(cn.x1 + 0.22, cn.x1 + 0.27, cn.y0, cn.y1, 0.22, 0.27, 0xc99a4a);
  /* the back bar, its mirror and its bottles */
  /* the back shelf: two rough boards, then a mirror, brackets, end pillars, a cornice, a brass frame, more pillars, lights
     under the boards, a crown, and gold */
  const ls = lvOf('shelf'), strim = ls >= 10 ? GD : BR, board = ls >= 2 ? 0x5e3a22 : 0x4a3626;
  B.tag('shelf'); M.tag('shelf'); G.tag('shelf');
  B.box(0.0, 0.62, cn.y0, 13.0, 0, 0.95, 0x4a2c1c, 0x2a1a12);
  B.box(0.0, 0.32, cn.y0, 13.0, 1.4, 1.45, board);
  B.box(0.0, 0.32, cn.y0, 13.0, 1.95, 2.0, board);
  if (ls >= 2) M.box(-0.05, 0.02, cn.y0 + 0.2, 12.8, 1.0, 2.6, 0x88939a);
  if (ls >= 3) for (let y = cn.y0 + 0.5; y < 13; y += 1.5) for (const h of [1.4, 1.95]) B.box(0.02, 0.26, y, y + 0.05, h - 0.16, h, 0x3a2416);
  const pillar = (y) => { B.box(0.0, 0.36, y - 0.08, y + 0.08, 0.95, 2.62, 0x3a2014); if (ls >= 10) M.box(0.0, 0.38, y - 0.09, y + 0.09, 2.5, 2.62, GD); };
  if (ls >= 4) { pillar(cn.y0 + 0.08); pillar(12.92); }
  if (ls >= 5) B.box(0.0, 0.44, cn.y0 - 0.06, 13.06, 2.62, 2.76, 0x3a2014, 0x4a2c1c);
  if (ls >= 6) for (const h of [1.0, 2.55]) M.box(0.02, 0.045, cn.y0 + 0.16, 12.84, h, h + 0.05, strim);
  if (ls >= 7) { const q = (13 - cn.y0) / 3; pillar(cn.y0 + q); pillar(cn.y0 + 2 * q); }
  if (ls >= 8) for (const h of [1.4, 1.95]) G.box(0.26, 0.31, cn.y0 + 0.1, 12.9, h - 0.025, h - 0.005, 0xffd9a0);
  if (ls >= 9) { const mid = (cn.y0 + 13) / 2; B.box(0.0, 0.4, mid - 1.1, mid + 1.1, 2.76, 2.9, 0x3a2014); B.box(0.0, 0.38, mid - 0.6, mid + 0.6, 2.9, 3.02, 0x4a2c1c); M.cyl(0.2, mid, 0.07, 3.02, 3.16, strim, 10); }
  if (ls >= 10) M.box(0.0, 0.46, cn.y0 - 0.07, 13.07, 2.74, 2.78, GD);
  B.tag(); M.tag(); G.tag();
  /* the bottles on it are your stock (bottles.js, placed by render.js): a new pub's shelves are bare */
  /* the stations: ice bin, taps, the speed rail, the sink, the register and the phone */
  B.box(1.95, 2.1, S.ice.y - 0.45, S.ice.y + 0.45, 0, 0.9, 0x9aa1a6);
  B.box(cn.x0 + 0.02, cn.x0 + 0.5, S.ice.y - 0.4, S.ice.y + 0.4, 0.98, 1.12, 0xe9f4fa, 0xf4fbff);
  /* the taps: dull steel, then chrome, a brass rim on the tray, a taller tower, a rail joining them, brass, a badge on the
     rail, taller again, the badge lit, and gold */
  const lt = lvOf('taps'), tcol = lt >= 10 ? GD : lt >= 6 ? BR : 0xc7ccd1, ttop = 1.1 + 0.4 * tapRise(lt), tmid = (S.tap0.y + S.tap1.y) / 2;
  padd('taps', tapRow(['tap0', 'tap1'].map(id => [cn.x0, S[id].y, new THREE.Color(cfg.drinks[S[id].drink].color)]), chromeMat, lt));
  M.tag('taps'); B.tag('taps'); G.tag('taps');
  M.box(cn.x0 + 0.06, cn.x0 + 0.3, S.tap0.y - 0.12, S.tap1.y + 0.12, 1.02, 1.11, lt >= 2 ? 0x8a9298 : 0x666c70);
  if (lt >= 3) M.box(cn.x0 + 0.04, cn.x0 + 0.32, S.tap0.y - 0.14, S.tap1.y + 0.14, 1.1, 1.118, lt >= 10 ? GD : BR);
  if (lt >= 5) M.box(cn.x0 + 0.118, cn.x0 + 0.154, S.tap0.y, S.tap1.y, ttop - 0.01, ttop + 0.035, tcol);
  if (lt >= 7) { M.box(cn.x0 + 0.1, cn.x0 + 0.17, tmid - 0.13, tmid + 0.13, ttop + 0.035, ttop + 0.25, tcol); (lt >= 9 ? G : B).box(cn.x0 + 0.17, cn.x0 + 0.178, tmid - 0.1, tmid + 0.1, ttop + 0.06, ttop + 0.225, lt >= 9 ? 0xffd070 : 0x7a1f1f); }
  M.tag(); B.tag(); G.tag();   // the drip tray under them
  B.box(cn.x0 + 0.05, cn.x0 + 0.35, S.shot.y - 0.5, S.shot.y + 0.5, 0.85, 0.98, 0x5a5f64);
  /* THE GLASS WASHER under the bar at its station: a steel box with a door, and a rack on top */
  /* the glass washer: a dull box, then bright steel and a rack, a window, a green light, a wider machine, brass, a second
     light and a panel, a taller machine with a lid, a lit window, and gold */
  const lw = lvOf('washer'), wy = S.wash.y, ww = lw >= 5 ? 0.38 : 0.3, wtrim = lw >= 10 ? GD : lw >= 6 ? BR : 0xc7ccd1, wh = lw >= 8 ? 0.93 : 0.85;
  B.tag('washer'); M.tag('washer'); G.tag('washer');
  M.box(cn.x0 + 0.02, cn.x0 + 0.6, wy - 0.3, wy + 0.3, 0.98, 1.0, 0xa9b0b5);
  if (lw >= 2) for (let k = -2; k <= 2; k++) M.box(cn.x0 + 0.06, cn.x0 + 0.56, wy + k * 0.11 - 0.008, wy + k * 0.11 + 0.008, 1.0, 1.035, 0xdfe5ea);
  B.box(0.62, 1.05, wy - ww, wy + ww, 0, wh, lw >= 2 ? 0x8a9298 : 0x5f666b, lw >= 2 ? 0x9aa2a8 : 0x6c7378);
  M.box(0.98, 1.06, wy - ww + 0.04, wy + ww - 0.04, 0.5, 0.53, wtrim);
  if (lw >= 3) (lw >= 9 ? G : B).box(1.05, 1.058, wy - ww + 0.08, wy + ww - 0.08, 0.14, 0.44, lw >= 9 ? 0x2f8fd0 : 0x16242c);
  if (lw >= 4) G.box(1.05, 1.06, wy - ww + 0.06, wy - ww + 0.1, 0.62, 0.66, 0x4dff7a);
  if (lw >= 7) { G.box(1.05, 1.06, wy - ww + 0.14, wy - ww + 0.18, 0.62, 0.66, 0xffc83d); B.box(1.05, 1.057, wy, wy + ww - 0.06, 0.6, 0.7, 0x1a1a1a); }
  if (lw >= 8) M.box(0.66, 1.0, wy - ww + 0.04, wy + ww - 0.04, wh, wh + 0.02, wtrim);
  B.tag(); M.tag(); G.tag();
  M.box(cn.x0 + 0.02, cn.x0 + 0.55, S.sink.y - 0.4, S.sink.y + 0.4, 1.0, 1.1, 0xa9b0b5);
  M.cyl(cn.x0 + 0.3, S.sink.y + 0.25, 0.025, 1.1, 1.45, 0xc7ccd1, 14);
  B.box(cn.x0 + 0.05, cn.x0 + 0.6, S.phone.y - 0.35, S.phone.y + 0.35, 1.1, 1.45, 0x2a2a2a, 0x3a3a3a);
  B.box(0.05, 0.45, S.phone.y - 0.15, S.phone.y + 0.15, 1.6, 1.85, 0x111111);
  /* stools: chrome posts; the seats are their own mesh so the vinyl can be any colour or pattern */
  /* the stools: a wooden post and a thin seat, then chrome, a foot plate, a padded seat, brass on the plate, a back rest,
     a trim ring, a brass post, a taller back, and gold with a button on the seat */
  const lst = lvOf('stools'), smet = lst >= 10 ? GD : lst >= 8 ? BR : 0xc7ccd1, sring = lst >= 10 ? GD : lst >= 5 ? BR : 0xc7ccd1, backTop = lst >= 9 ? 1.14 : 1.0;
  M.tag('stools'); B.tag('stools');
  for (const y of map.stools) {
    if (lst < 2) { B.cyl(map.stoolX, y, 0.045, 0, 0.72, 0x5a3a22, 8); B.cyl(map.stoolX, y, 0.2, 0, 0.04, 0x4a2e1a, 12); }
    else { M.cyl(map.stoolX, y, 0.05, 0, 0.72, smet, 14); M.cyl(map.stoolX, y, 0.22, 0.02, 0.05, smet, 20); }
    if (lst >= 3) M.cyl(map.stoolX, y, 0.17, 0.3, 0.325, sring, 16);
    if (lst >= 7) M.cyl(map.stoolX, y, 0.275, 0.695, 0.72, sring, 20);
    if (lst >= 6) for (const d of [-0.16, 0.16]) M.cyl(map.stoolX + 0.24, y + d, 0.015, 0.74, backTop - 0.02, smet, 6);
    if (lst >= 10) M.cyl(map.stoolX, y, 0.05, 0.85, 0.862, GD, 10);
  }
  M.tag(); B.tag();
  const seatR = lst >= 4 ? 0.26 : 0.22, seatH = lst >= 4 ? 0.13 : 0.08;
  /* a seat and its back rest are one shape, so all the stools are one draw call */
  const seatParts = [[new THREE.CylinderGeometry(seatR, seatR, seatH, 28), placed(0, 0.72 + seatH / 2, 0)]];
  if (lst >= 6) seatParts.push([new THREE.BoxGeometry(0.07, backTop - 0.86, 0.5), placed(0.24 / K, (backTop + 0.86) / 2, 0)]);
  const seatMat = st.stools === 'leopard' ? new THREE.MeshStandardMaterial({ map: leopardTex, roughness: 0.6 }) : lacquer({ color: lst >= 2 ? LOOK.stools[st.stools] || LOOK.stools.red : dim(LOOK.stools[st.stools] || LOOK.stools.red, 0.6), roughness: lst >= 2 ? 0.4 : 0.8, clearcoat: lst >= 2 ? 0.7 : 0 });
  const seats = new THREE.InstancedMesh(fuse(seatParts), seatMat, map.stools.length);
  const m4 = new THREE.Matrix4();
  map.stools.forEach((y, i) => { m4.makeTranslation(W(map.stoolX), 0, Zof(y)); seats.setMatrixAt(i, m4); });
  seats.castShadow = true; padd('stools', seats);
  /* the door: a frame and a mat in the cutaway south wall, and the sidewalk sign */
  /* the door and its sign: a bare frame and a plain board, then a gold border on the sign, a green frame and a red mat with
     a brass sill, a lamp on the sign, a header board, lanterns, a finer sign, planters, a wide frame with kick plates, and gold */
  const ld = lvOf('door'), dtrim = ld >= 10 ? GD : BR, dcol = ld >= 3 ? 0x1d3a2a : 0x3a2416, dw = ld >= 9 ? 0.24 : 0.15, dx = map.doorIn[0];
  for (const b of [B, M, G]) { b.at(dx, -0.05); b.tag('door'); }
  B.box(dx - 0.6 - dw, dx - 0.6, -0.15, 0.05, 0, 2.3, dcol);
  B.box(dx + 0.6, dx + 0.6 + dw, -0.15, 0.05, 0, 2.3, dcol);
  B.box(dx - 0.6 - dw, dx + 0.6 + dw, -0.15, 0.05, 2.3, 2.45, dcol);
  if (ld >= 5) { B.box(dx - 0.7 - dw, dx + 0.7 + dw, -0.18, 0.08, 2.45, 2.62, 0x16301f); M.box(dx - 0.7 - dw, dx + 0.7 + dw, -0.19, 0.09, 2.5, 2.53, dtrim); }
  if (ld >= 6) for (const k of [-1, 1]) { const lx = dx + k * (0.75 + dw); G.box(lx - 0.07, lx + 0.07, -0.13, 0.03, 1.76, 1.98, 0xffc070); B.box(lx - 0.09, lx + 0.09, -0.15, 0.05, 1.98, 2.03, 0x1a1a1a); B.box(lx - 0.09, lx + 0.09, -0.15, 0.05, 1.72, 1.76, 0x1a1a1a); }
  if (ld >= 8) for (const k of [-1, 1]) { B.box(dx + k * 1.45 - 0.22, dx + k * 1.45 + 0.22, -0.5, -0.12, 0, 0.42, 0x4a3424); B.box(dx + k * 1.45 - 0.19, dx + k * 1.45 + 0.19, -0.47, -0.15, 0.42, 0.68, 0x2f6b3a, 0x3f8a4a); }
  if (ld >= 9) for (const k of [-1, 1]) M.box(dx + k * (0.6 + dw / 2) - dw / 2 - 0.01, dx + k * (0.6 + dw / 2) + dw / 2 + 0.01, -0.16, 0.06, 0, 0.3, dtrim);
  for (const b of [B, M, G]) b.at();
  if (ld >= 3) { B.box(dx - 0.6, dx + 0.6, 0.18, 0.98, 0, 0.02, 0x5a1f1f); M.box(dx - 0.6, dx + 0.6, 0.05, 0.11, 0, 0.016, dtrim); }
  else B.box(dx - 0.5, dx + 0.5, 0.2, 0.9, 0, 0.02, 0x2a2a2a);
  for (const b of [B, M, G]) b.tag();
  const sg = S.sign;
  B.at(sg.x, sg.y - 0.15);
  B.box(sg.x - 0.3, sg.x + 0.3, sg.y - 0.18, sg.y - 0.12, 0, 0.9, 0x2a2a2a);
  B.box(sg.x - 0.26, sg.x + 0.26, sg.y - 0.19, sg.y - 0.18, 0.15, 0.85, 0x26302b);
  B.at();
  /* the patio: pavers, a fence, string lights overhead */
  if (map.patio) {
    const pb = map.patioBox;
    const pav = canvasTex(128, 128, (g, w, h) => { const r = grain(3); g.fillStyle = '#4a3a30'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 16; x < w; x += 32) { g.fillStyle = 'hsl(12,' + (25 + r() * 15) + '%,' + (28 + r() * 10) + '%)'; g.fillRect(x + 1, y + 1, 30, 14); } }, [3, 6]);
    const pf = new THREE.Mesh(new THREE.PlaneGeometry(pb.x1 - pb.x0 + 0.8, pb.y1 - pb.y0 + 0.6), new THREE.MeshStandardMaterial({ map: pav, roughness: 0.9 }));
    pf.scale.set(1 / K, 1 / K, 1); pf.rotation.x = -Math.PI / 2; pf.position.set(W((pb.x0 + pb.x1) / 2 + 0.1), 0.005, Zof((pb.y0 + pb.y1) / 2)); pf.receiveShadow = true; group.add(pf);
    for (let y = pb.y0 - 0.3; y <= pb.y1 + 0.35; y += 0.5) B.box(pb.x1 + 0.35, pb.x1 + 0.45, y, y + 0.08, 0, 1.2, 0x6b4a2a);
    for (let x = W8 + 0.4; x <= pb.x1 + 0.4; x += 0.5) { B.box(x, x + 0.08, pb.y0 - 0.35, pb.y0 - 0.25, 0, 1.2, 0x6b4a2a); B.box(x, x + 0.08, pb.y1 + 0.3, pb.y1 + 0.4, 0, 1.2, 0x6b4a2a); }
    B.box(pb.x1 + 0.35, pb.x1 + 0.45, pb.y0 - 0.3, pb.y1 + 0.4, 1.0, 1.08, 0x7a5a32);
    for (let i = 0; i < 4; i++) for (let k = 0; k <= 10; k++) {
      const y = pb.y0 + 0.6 + i * 2.6, x = W8 + 0.4 + k * (pb.x1 - W8) / 10, sag = Math.sin(k / 10 * Math.PI) * 0.35;
      G.box(x - 0.04, x + 0.04, y - 0.04, y + 0.04, 2.6 - sag, 2.68 - sag, [0xffd58a, 0xff9a6a, 0xfff2c0][k % 3]);
    }
    out.patioLight = new THREE.PointLight(0xffc27a, 6, 9, 1.4); out.patioLight.position.set(W((pb.x0 + pb.x1) / 2), 2.4, Zof(8.5)); group.add(out.patioLight);
  }
  /* the lamps: a bare bulb on a cord, then a small shade, a full one, a brass cap and chain, a wider shade, a second tier,
     a globe, a brass rim, a brighter light, and gold hung with crystal */
  const ll = lvOf('lamps'), ltrim = ll >= 10 ? GD : BR, lampWide = ll >= 5 ? 1.25 : ll >= 3 ? 1 : 0.7;
  const lampAt = (map.barExt ? [3.2, 6.4, 9.4, 12.0] : [4.6, 8.0, 11.4]).map(y => [2.5, y]);
  for (let x = 10; x < W8; x += 4) for (const y of [4.5, 10]) lampAt.push([x, y]);
  for (const b of [B, M, G]) b.tag('lamps');
  for (const [x, y] of lampAt) {
    if (ll >= 4) { M.cyl(x, y, 0.07, 2.88, 2.95, ltrim, 10); M.cyl(x, y, 0.014, 2.95, 3.4, ltrim, 5); } else B.cyl(x, y, 0.008, ll >= 2 ? 2.88 : 2.66, 3.4, 0x1a1a1a, 5);
    if (ll >= 6) B.cyl(x, y, 0.15, 2.9, 3.0, LOOK.lamps[st.lamps] || LOOK.lamps.green, 14);
    if (ll >= 8) M.cyl(x, y, 0.32 * lampWide + 0.02, 2.585, 2.605, ltrim, 20);
    if (ll >= 10) for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, r = (0.32 * lampWide + 0.02) * K; G.box(x + Math.cos(a) * r - 0.014, x + Math.cos(a) * r + 0.014, y + Math.sin(a) * r - 0.014, y + Math.sin(a) * r + 0.014, 2.47, 2.58, 0xfff2c8); }
  }
  for (const b of [B, M, G]) b.tag('floor');
  {
    const fx0 = cn.x1 + 1.15, fx1 = W8 - 0.25, fy0 = 1.3, fy1 = 13.5, ftrim = lf >= 10 ? GD : BR;
    const ring = (b, d, wd, h, col) => { b.box(fx0 + d, fx1 - d, fy0 + d, fy0 + d + wd, 0, h, col); b.box(fx0 + d, fx1 - d, fy1 - d - wd, fy1 - d, 0, h, col); b.box(fx0 + d, fx0 + d + wd, fy0 + d, fy1 - d, 0, h, col); b.box(fx1 - d - wd, fx1 - d, fy0 + d, fy1 - d, 0, h, col); };
    if (lf >= 4) { B.box(0.7, W8 + 0.2, 14.1, 14.2, 0, 0.14, 0x2e1a10); if (!map.patio) B.box(W8 + 0.1, W8 + 0.2, 0, 14.1, 0, 0.14, 0x2e1a10); }
    if (lf >= 5) B.box(map.doorIn[0] - 0.55, map.doorIn[0] + 0.55, 1.0, 3.4, 0, 0.012, 0x6a1f24, 0x7a262b);
    if (lf >= 6) ring(B, 0, 0.12, 0.006, 0x2a1810);
    if (lf >= 7) ring(M, 0.16, 0.03, 0.007, ftrim);
    if (lf >= 8) B.box(cn.x1 + 0.28, cn.x1 + 0.98, cn.y0 + 0.1, cn.y1 - 0.1, 0, 0.008, 0x3a1518, 0x4a1a1e);
    if (lf >= 9) { const mx = (fx0 + fx1) / 2; B.cyl(mx, 7.4, 0.95, 0, 0.008, 0x2a1810, 24); M.cyl(mx, 7.4, 0.8, 0, 0.011, ftrim, 24); B.cyl(mx, 7.4, 0.68, 0, 0.014, 0x5a1f1f, 24); M.cyl(mx, 7.4, 0.2, 0, 0.017, ftrim, 10); }
    if (lf >= 10) ring(M, 0.03, 0.05, 0.009, GD);
  }
  for (const b of [B, M, G]) b.tag();
  const cut = (b) => opt.only || opt.skip ? b.part(keep) : b;
  const bm = cut(B).mesh(flat), mm = cut(M).mesh(shiny);
  bm.castShadow = mm.castShadow = true; bm.receiveShadow = mm.receiveShadow = true;
  if (opt.only) bm.userData.piece = mm.userData.piece = opt.only;
  group.add(bm, mm);
  for (const [b, mat] of [[T, varnish], [Bt, bottleGlass]]) if (cut(b).p.length) { const m = cut(b).mesh(mat); m.castShadow = true; m.receiveShadow = b === T; if (opt.only) m.userData.piece = opt.only; group.add(m); }
  if (cut(G).p.length) { const m = cut(G).mesh(new THREE.MeshBasicMaterial({ vertexColors: true })); if (opt.only) m.userData.piece = opt.only; group.add(m); }
  /* the windows on the east wall: night outside, headlights sweeping by */
  const winMat = new THREE.MeshBasicMaterial({ color: 0x0d1c33 });
  out.wins = []; const panes = [];
  for (const y of map.patio ? [3.2, 12] : [5.5, 9.5]) {
    panes.push([new THREE.PlaneGeometry(2.0, 1.3), placed(W(W8 + 0.15), 1.9, Zof(y), 0, -Math.PI / 2)]);
    const sweep = glow(0xfff2c8, 1.1, 0); sweep.position.set(W(W8 + 0.1), 1.7, Zof(y)); group.add(sweep); out.wins.push({ y, sweep });
  }
  group.add(new THREE.Mesh(fuse(panes), winMat));
  /* the pendants over the bar, one every three and a bit metres */
  const shadeMat = lacquer({ color: LOOK.lamps[st.lamps] || LOOK.lamps.green, roughness: 0.4, metalness: st.lamps === 'copper' ? 0.85 : 0.2, side: THREE.DoubleSide, emissive: st.lamps === 'milk' ? 0x8a7a5a : 0x000000 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe0a8 });
  const shades = [], bulbs = [], cone = new THREE.ConeGeometry(0.32, 0.3, 28, 1, true), globe = new THREE.SphereGeometry(0.09, 8, 6), gs = ll >= 7 ? 1.6 : 1;
  out.pendants = []; out.lampGain = ll >= 9 ? 9 : 7;
  lampAt.forEach(([x, y], i) => {
    const bar = x < 10, L = new THREE.PointLight(0xffa860, bar ? out.lampGain : out.lampGain - 1, bar ? 7.5 : 8, 1.4); L.position.set(W(x), 2.55, Zof(y)); group.add(L);
    if (ll >= 2) shades.push([cone, placed(W(x), 2.75, Zof(y), 0, 0, 0, lampWide, ll >= 3 ? 1 : 0.8, lampWide)]);
    bulbs.push([globe, placed(W(x), 2.6, Zof(y), 0, 0, 0, gs, gs, gs)]);
    const g = glow(0xffb060, ll >= 9 ? 2.1 : 1.6, ll >= 9 ? 0.65 : 0.55); g.position.set(W(x), 2.5, Zof(y)); padd('lamps', g);
    if (bar) out.pendants.push(L);
  });
  /* every shade is one mesh and every bulb another, however many lamps the room has */
  if (shades.length) padd('lamps', new THREE.Mesh(fuse(shades), shadeMat));
  padd('lamps', new THREE.Mesh(fuse(bulbs), bulbMat));
  /* the neon on the back wall: the bar's name, in the colour chosen */
  const nc = '#' + new THREE.Color(LOOK.neon[st.neon] || LOOK.neon.pink).getHexString();
  const name = (layout.name || 'The Corner Tap').toUpperCase();
  const neonTex = temp(canvasTex(512, 128, (g, w, h) => {
    const size = Math.min(52, Math.floor(900 / Math.max(8, name.length)));
    g.font = '900 ' + size + 'px "Arial Rounded MT Bold", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (st.neon === 'rainbow') { const gr = g.createLinearGradient(40, 0, w - 40, 0); ['#ff3d8b', '#ffc83d', '#3dff8b', '#3db8ff', '#b03dff'].forEach((c, i) => gr.addColorStop(i / 4, c)); g.strokeStyle = gr; g.shadowColor = '#ffffff'; }
    else { g.strokeStyle = nc; g.shadowColor = nc; }
    g.shadowBlur = 24; g.lineWidth = 6; g.strokeText(name, w / 2, h / 2); g.strokeText(name, w / 2, h / 2);
    g.shadowBlur = 4; g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1.2; g.strokeText(name, w / 2, h / 2);
  }));
  out.neon = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  out.neon.position.set(W(2.6), 2.75, Zof(14.15)); group.add(out.neon);
  out.neonLight = new THREE.PointLight(LOOK.neon[st.neon] || LOOK.neon.pink, 3, 6, 1.5); out.neonLight.position.set(W(2.6), 2.6, Zof(13.5)); group.add(out.neonLight);
  out.rainbow = st.neon === 'rainbow';
  /* THE PUB SIGN (the owner, 2026-12-03: "a little bit more of a pub feel"): the name painted in gold on a
     dark green board, hung from an iron bracket by the door, the way a pub's name hangs over its street */
  const signTex = temp(canvasTex(512, 240, (g, w, h) => {
    g.fillStyle = '#1d3a2a'; g.fillRect(0, 0, w, h);
    const leaf = ld >= 10 ? '#ffd35a' : '#c9a24a';
    if (ld >= 2) { g.strokeStyle = leaf; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); g.lineWidth = 2; g.strokeRect(20, 20, w - 40, h - 40); }
    if (ld >= 7) { g.fillStyle = leaf; for (const [x, y] of [[32, 32], [w - 32, 32], [32, h - 32], [w - 32, h - 32]]) { g.beginPath(); g.moveTo(x, y - 11); g.lineTo(x + 11, y); g.lineTo(x, y + 11); g.lineTo(x - 11, y); g.fill(); } g.lineWidth = 2; g.strokeStyle = leaf; g.strokeRect(27, 27, w - 54, h - 54); }
    if (ld >= 10) { g.fillStyle = leaf; for (const dx2 of [-34, 0, 34]) { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 5 : 12, a = i / 10 * TAU - Math.PI / 2; g.lineTo(w / 2 + dx2 + Math.cos(a) * r, 50 + Math.sin(a) * r); } g.fill(); } }
    /* THE NAME FITS THE BOARD (the owner, 2026-12-09: "The name gets cut off on the bar sign"): a long name breaks into two
       lines at the space nearest its middle, and the letters shrink until the widest line is inside the gold border */
    const words = name.split(' '); let lines = [name];
    if (name.length > 11 && words.length > 1) {
      let best = 1; for (let k = 1; k < words.length; k++) if (Math.abs(words.slice(0, k).join(' ').length - name.length / 2) < Math.abs(words.slice(0, best).join(' ').length - name.length / 2)) best = k;
      lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = lines.length > 1 ? (ld >= 10 ? 72 : 84) : 96;
    for (; size > 14; size -= 2) { g.font = '700 ' + size + 'px Georgia, "Times New Roman", serif'; if (Math.max(...lines.map(l => g.measureText(l).width)) <= w - 72) break; }
    lines.forEach((l, k) => { const y = h / 2 + (ld >= 10 ? 12 : 0) + (k - (lines.length - 1) / 2) * size * 1.08; g.fillStyle = '#3a2a10'; g.fillText(l, w / 2 + 2, y + 3); g.fillStyle = '#e8c56a'; g.fillText(l, w / 2, y); });
  }));
  const sx = W(map.doorIn[0] - 1.9), sz = Zof(0.55);
  /* THE SIGNS BELONG TO THE BUILDING (the owner, 2026-12-09: "they need to be at the right perspective and angle to fit into
     the scene"). Turned to the camera they read well but floated like stickers. So each lies on one of the room's own axes,
     as every wall does: the name hangs out from the front wall on its bracket, the way a pub's sign hangs over the street,
     and OPEN sits square in the wall over the door. They are big enough to read at that slant. */
  const hang = (x, y, z, turn, id) => { const G = new THREE.Group(); G.rotation.y = turn; G.position.set(x, y, z); return padd(id, G); };
  const nameG = hang(sx, 2.75, sz, Math.PI / 2, 'door'); out.nameG = nameG;
  const sign = new THREE.Mesh(boardGeometry(2.5, 1.17, 0.06), [new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: 0.7 }), new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0.45, roughness: 0.6 })]);
  nameG.add(sign);
  const iron = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.6, roughness: 0.5 });
  const bracket = [[new THREE.BoxGeometry(2.7, 0.05, 0.05), placed(0, 0.88, 0)]];
  for (const dx of [-0.95, 0.95]) bracket.push([new THREE.CylinderGeometry(0.014, 0.014, 0.3, 6), placed(dx, 0.73, 0)]);
  if (ld >= 4) { const signLamp = glow(0xffc070, 1.2, 0.35); signLamp.position.set(0, 0.3, 0.3); nameG.add(signLamp); bracket.push([new THREE.BoxGeometry(0.04, 0.04, 0.34), placed(0, 0.86, 0.16)]); }
  nameG.add(new THREE.Mesh(fuse(bracket), iron));
  /* OPEN, over the door (the owner, 2026-12-09: "I want the open sign to look like a true open sign"): the neon sign every
     bar has in its window. A black board in a frame, OPEN in red tube and a blue tube round it. The tubes are there, cold and
     grey, when the pub is shut; flipping the sign lights them (`openSign` is the lit layer, faded in by the renderer). */
  /* IT GROWS WITH ITS LEVEL, through the signs in the owner's photos. It starts as the boxed sign the owner approved, then:
     a green box, an oval on chains, a double oval, an oval of LED dots, LED dots in two colours, a tall blade sign, a blade
     with an arrow down to the door, a pink marquee ringed with bulbs, and at the top a bigger marquee with a third ring. */
  const lo = lvOf('open');
  const OPEN = [null, ['box', 1.45, 0.65, 512, 224], ['box2', 1.45, 0.65, 512, 224], ['oval', 1.5, 0.8, 512, 272], ['oval2', 1.6, 0.85, 512, 272], ['led', 1.6, 0.85, 512, 272], ['led2', 1.7, 0.9, 512, 272],
    ['tall', 0.5, 1.46, 512, 1493], ['arrow', 0.5, 1.82, 512, 1856], ['marquee', 1.95, 1.0, 512, 264], ['marquee2', 2.35, 1.2, 512, 264]][Math.min(10, lo)];
  const [okind, ow, oh] = OPEN, oTall = oh > ow, oOval = /oval|led|marquee/.test(okind), oDots = /led|marquee/.test(okind);
  const openArt = (lit) => temp(canvasTex(OPEN[3], OPEN[4], (g, w, h) => {
    if (oTall) { const k = w / 192; g.scale(k, k); w = 192; h /= k; }   // a blade is drawn 192 wide, at the other signs' pixel size
    const tube = (col, glowCol, lw, path, dots) => {
      g.lineJoin = g.lineCap = 'round'; g.setLineDash(dots ? [0.5, dots] : []);
      if (lit) { g.shadowColor = glowCol; g.shadowBlur = 5; } g.strokeStyle = lit ? glowCol : '#3b3b40'; g.lineWidth = lw + (lit ? 6 : 0); path();
      if (lit) { g.shadowBlur = 0; g.strokeStyle = col; g.lineWidth = lw * 0.45; path(); }
      g.setLineDash([]);
    };
    const edge = (inset) => { g.beginPath(); if (oOval) g.ellipse(w / 2, h / 2, w / 2 - inset, h / 2 - inset, 0, 0, TAU); else g.roundRect(inset, inset, w - inset * 2, h - inset * 2, Math.min(44, w / 5)); };
    if (!lit) { g.fillStyle = '#0b0b0d'; edge(3); g.fill(); g.strokeStyle = '#2a2a2e'; g.lineWidth = 8; edge(5); g.stroke(); }
    const BLUE = ['#5aa2ff', '#1f5cff'], GREEN = ['#7dffa6', '#12c24a'], RED = ['#ff8a5c', '#ff2a12'], PINK = ['#ffb8e6', '#ff2aa8'], GOLD = ['#fff0b0', '#ffb020'];
    const rim = { box: BLUE, box2: GREEN, oval: BLUE, oval2: BLUE, led: BLUE, led2: GREEN, tall: BLUE, arrow: BLUE, marquee: GOLD, marquee2: GOLD }[okind];
    if (rim) tube(rim[0], rim[1], 12, () => { edge(22); g.stroke(); }, /marquee/.test(okind) ? 26 : oDots ? 20 : 0);
    if (okind === 'oval2') tube(GOLD[0], GOLD[1], 6, () => { edge(42); g.stroke(); });
    if (okind === 'led2') tube(BLUE[0], BLUE[1], 9, () => { edge(44); g.stroke(); }, 18);
    if (/marquee/.test(okind)) tube(PINK[0], PINK[1], 6, () => { edge(46); g.stroke(); });
    if (okind === 'marquee2') tube(BLUE[0], BLUE[1], 5, () => { edge(60); g.stroke(); }, 14);
    /* the letters are bent tube, one line each, the way a real neon OPEN is made (the owner's reference photos, 2026-12-09).
       No font: a font's outline closes up at this size. Each is drawn into the box it is given, so the word can run across
       or stack down a blade. */
    const LET = {
      O: (x, y, a, b) => { g.moveTo(x + a, y + b / 2); g.ellipse(x + a / 2, y + b / 2, a / 2, b / 2, 0, 0, TAU); },
      P: (x, y, a, b) => { g.moveTo(x, y + b); g.lineTo(x, y); g.lineTo(x + a * 0.5, y); g.bezierCurveTo(x + a * 1.12, y, x + a * 1.12, y + b * 0.54, x + a * 0.5, y + b * 0.54); g.lineTo(x, y + b * 0.54); },
      E: (x, y, a, b) => { g.moveTo(x + a, y); g.lineTo(x, y); g.lineTo(x, y + b); g.lineTo(x + a, y + b); g.moveTo(x, y + b / 2); g.lineTo(x + a * 0.8, y + b / 2); },
      N: (x, y, a, b) => { g.moveTo(x, y + b); g.lineTo(x, y); g.lineTo(x + a, y + b); g.lineTo(x + a, y); },
    };
    const word = (x0, y0, x1, y1) => { g.beginPath(); [...'OPEN'].forEach((c, i) => oTall ? LET[c](x0, y0 + (y1 - y0) * i / 4 + 8, x1 - x0, (y1 - y0) / 4 - 22) : LET[c](x0 + (x1 - x0) * i / 4 + 9, y0, (x1 - x0) / 4 - 22, y1 - y0)); g.stroke(); };
    const ink = /marquee/.test(okind) ? PINK : RED;
    const area = oTall ? [54, 50, 138, okind === 'arrow' ? 500 : h - 46] : okind === 'box' || okind === 'box2' ? [64, 56, 458, 170] : okind === 'oval' ? [100, 88, 422, 184] : okind === 'marquee2' ? [128, 100, 394, 168] : [116, 96, 406, 176];
    tube(ink[0], ink[1], oTall ? 11 : 13, () => word(...area), /led/.test(okind) ? 17 : 0);
    if (okind === 'arrow') tube(GOLD[0], GOLD[1], 11, () => { g.beginPath(); g.moveTo(96, 524); g.lineTo(96, 650); g.moveTo(56, 606); g.lineTo(96, 654); g.lineTo(136, 606); g.stroke(); });
  }));
  /* a blade sign stands up from over the door; the others hang square in the wall over it */
  const openG = hang(W(map.doorIn[0]), 2.68 + oh / 2, Zof(-0.05), 0, 'open'); out.openG = openG; out.openSize = [ow, oh];
  /* unlit on purpose: a shiny black board picks up the studio's reflections and goes grey. An oval is cut out of its board. */
  const dark = openArt(false);
  const face = new THREE.PlaneGeometry(ow, oh), twoSided = (z) => fuse([[face, placed(0, 0, z)], [face, placed(0, 0, -z, 0, Math.PI)]]);   // one seen from the street, one from the room
  if (oOval) openG.add(new THREE.Mesh(twoSided(0.02), new THREE.MeshBasicMaterial({ map: dark, alphaTest: 0.5, transparent: false })));
  else openG.add(new THREE.Mesh(boardGeometry(ow, oh, 0.06), [new THREE.MeshBasicMaterial({ color: 0x0b0b0d }), new THREE.MeshBasicMaterial({ map: dark })]));
  if (!oTall) { const len = lo >= 3 ? 0.3 : 0.16, link = new THREE.CylinderGeometry(0.01, 0.01, len, 6); openG.add(new THREE.Mesh(fuse([-1, 1].map(k => [link, placed(k * ow * (oOval ? 0.22 : 0.27), oh / 2 - (oOval ? 0.03 : 0) + len / 2, 0)])), iron)); }
  out.openSign = new THREE.Group();
  const litArt = openArt(true);
  out.openSign.add(new THREE.Mesh(twoSided(0.035), new THREE.MeshBasicMaterial({ map: litArt, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, toneMapped: false })));
  openG.add(out.openSign);
  /* a lamp inside the door, over where the line waits: the lamps over the bar do not reach this far */
  { const L = new THREE.PointLight(0xffb878, 5, 5.5, 1.4); L.position.set(W(map.doorIn[0] - 1.2), 2.3, Zof(0.15)); group.add(L); }
  out.openGlow = glow(0xff5a4a, 1.4, 0); out.openGlow.position.set(0, 0, 0.15); openG.add(out.openGlow);
  out.neon.userData.piece = 'neon';
  out.lvOf = lvOf;
  if (opt.only || opt.skip) {
    const mine = group.children.filter(o => o.userData.piece === (opt.only || opt.skip));
    if (opt.skip) for (const o of mine) group.remove(o);
    else { const g = new THREE.Group(); for (const o of mine) if (!o.isMesh || !o.geometry.attributes.position || o.geometry.attributes.position.count) g.add(o); out.group = g; }
  }
  return out;
}

/* ---------------------------------------------------------------- the decor */
/* Seats in a placed piece, and the height a drink stands at in front of each, for the renderer. */
export function seatHeight(kind) { return kind === 'stool' ? 0.82 : kind === 'hightop' ? 0 : kind === 'picnic' ? 0.45 : 0.48; }
export function drinkSpot(seat) {
  const d = { e: [0.32, 0], w: [-0.32, 0], n: [0, 0.32], s: [0, -0.32] }[seat.face] || [0, 0];
  if (seat.kind === 'stool') return [seat.x - 0.45, seat.y, 1.18];
  return [seat.x + d[0], seat.y + d[1], seat.kind === 'hightop' ? 1.14 : seat.kind === 'picnic' ? 0.8 : 0.84];
}

function drawFloorPiece(B, M, G, it, def) {
  const c = cellsOf(def, it), x0 = c.x0, x1 = c.x0 + c.cw, y0 = c.y0, y1 = c.y0 + c.cd, cx = c.cx, cy = c.cy;
  B.at(cx, cy); M.at(cx, cy); G.at(cx, cy);   // the piece shrinks toward its middle; render.js seats its guests the same way
  drawFloorPieceAt(B, M, G, it, c, x0, x1, y0, y1, cx, cy);
  B.at(); M.at(); G.at();
}
/* the level of the tables being drawn (`CONFIG.upgrade.pieces.tables`), set by whoever builds the decor */
let tableLv = 1;
export const setTableLevel = (lv) => { const was = tableLv; tableLv = Math.max(1, lv | 0); return was; };
function drawFloorPieceAt(B, M, G, it, c, x0, x1, y0, y1, cx, cy) {
  const wood = 0x5a3420, dark = 0x2a1a12, chair = (x, y) => { B.box(x - 0.2, x + 0.2, y - 0.2, y + 0.2, 0.44, 0.5, 0x6b3f22); for (const [a, b] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) B.box(x + a - 0.02, x + a + 0.02, y + b - 0.02, y + b + 0.02, 0, 0.44, dark); };
  switch (it.id) {
    case 'table2': case 'table4': {
      const inset = 0.42;
      /* the tables: a dull top, then a clean one, an edge band, a foot, brass on the foot, an inlay, a collar, a candle, a
         runner, and gold */
      const tl = tableLv, tm = tl >= 10 ? 0xffc83d : 0xc99a4a;
      B.box(x0 + inset, x1 - inset, y0 + inset, y1 - inset, 0.74, 0.8, tl >= 2 ? wood : 0x3e2a1e, tl >= 2 ? 0x6b3f22 : 0x4a3222);
      M.cyl(cx, cy, 0.05, 0, 0.74, 0x222222, 14);
      if (tl >= 3) B.box(x0 + inset - 0.03, x1 - inset + 0.03, y0 + inset - 0.03, y1 - inset + 0.03, 0.72, 0.75, 0x2a1810);
      if (tl >= 4) M.cyl(cx, cy, 0.24, 0, 0.04, tl >= 5 ? tm : 0x3a3a3c, 16);
      if (tl >= 6) (tl >= 10 ? M : B).box(x0 + inset + 0.12, x1 - inset - 0.12, y0 + inset + 0.12, y1 - inset - 0.12, 0.8, 0.803, tl >= 10 ? tm : 0x8a5a30);
      if (tl >= 7) M.cyl(cx, cy, 0.09, 0.62, 0.74, tm, 12);
      if (tl >= 9) B.box(cx - 0.13, cx + 0.13, y0 + inset, y1 - inset, 0.803, 0.806, 0x6a1f24);
      if (tl >= 8) { M.cyl(cx, cy, 0.05, 0.806, 0.83, tm, 10); G.cyl(cx, cy, 0.022, 0.83, 0.93, 0xffe0a0, 6); }
      if (it.id === 'table2') { if (c.cw >= c.cd) { chair(x0 + 0.3, cy); chair(x1 - 0.3, cy); } else { chair(cx, y0 + 0.3); chair(cx, y1 - 0.3); } }
      else { chair(x0 + 0.25, cy); chair(x1 - 0.25, cy); chair(cx, y0 + 0.25); chair(cx, y1 - 0.25); }
      break;
    }
    case 'hightop': { const tl = tableLv, tm = tl >= 10 ? 0xffc83d : 0xc99a4a; M.cyl(cx, cy, 0.05, 0, 1.05, 0x1a1412, 14); B.cyl(cx, cy, 0.36, 1.05, 1.1, tl >= 2 ? 0x3a1f12 : 0x2c2018, 14); if (tl >= 4) M.cyl(cx, cy, 0.24, 0, 0.04, tl >= 5 ? tm : 0x3a3a3c, 16); if (tl >= 7) M.cyl(cx, cy, 0.09, 0.93, 1.05, tm, 12); if (tl >= 8) { M.cyl(cx, cy, 0.05, 1.1, 1.125, tm, 10); G.cyl(cx, cy, 0.022, 1.125, 1.22, 0xffe0a0, 6); } break; }
    case 'booth': {
      const flat = c.cw >= c.cd, vinyl = 0x8a1f24;
      if (flat) {
        B.box(x0 + 0.05, x0 + 0.5, y0 + 0.1, y1 - 0.1, 0, 0.46, vinyl); B.box(x0 + 0.05, x0 + 0.18, y0 + 0.1, y1 - 0.1, 0.46, 1.2, vinyl);
        B.box(x1 - 0.5, x1 - 0.05, y0 + 0.1, y1 - 0.1, 0, 0.46, vinyl); B.box(x1 - 0.18, x1 - 0.05, y0 + 0.1, y1 - 0.1, 0.46, 1.2, vinyl);
        B.box(cx - 0.4, cx + 0.4, y0 + 0.25, y1 - 0.25, 0.72, 0.78, wood);
      } else {
        B.box(x0 + 0.1, x1 - 0.1, y0 + 0.05, y0 + 0.5, 0, 0.46, vinyl); B.box(x0 + 0.1, x1 - 0.1, y0 + 0.05, y0 + 0.18, 0.46, 1.2, vinyl);
        B.box(x0 + 0.1, x1 - 0.1, y1 - 0.5, y1 - 0.05, 0, 0.46, vinyl); B.box(x0 + 0.1, x1 - 0.1, y1 - 0.18, y1 - 0.05, 0.46, 1.2, vinyl);
        B.box(x0 + 0.25, x1 - 0.25, cy - 0.4, cy + 0.4, 0.72, 0.78, wood);
      }
      M.cyl(cx, cy, 0.05, 0, 0.72, 0x222222, 14);
      break;
    }
    case 'picnic': {
      const pw = 0x8a6038;
      B.box(x0 + 0.15, x1 - 0.15, cy - 0.4, cy + 0.4, 0.72, 0.78, pw);
      B.box(x0 + 0.15, x1 - 0.15, y0 + 0.1, y0 + 0.4, 0.4, 0.46, pw); B.box(x0 + 0.15, x1 - 0.15, y1 - 0.4, y1 - 0.1, 0.4, 0.46, pw);
      for (const x of [x0 + 0.3, x1 - 0.3]) B.box(x - 0.04, x + 0.04, y0 + 0.15, y1 - 0.15, 0, 0.72, 0x5a3a20);
      break;
    }
    case 'plant': B.cyl(cx, cy, 0.22, 0, 0.42, 0xa0522d, 10); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; B.box(cx + Math.cos(a) * 0.1 - 0.04, cx + Math.cos(a) * 0.1 + 0.04, cy + Math.sin(a) * 0.1 - 0.04, cy + Math.sin(a) * 0.1 + 0.04, 0.42, 1.0 + (k % 3) * 0.15, 0x6b4a2a); B.box(cx + Math.cos(a) * 0.35 - 0.2, cx + Math.cos(a) * 0.35 + 0.2, cy + Math.sin(a) * 0.35 - 0.12, cy + Math.sin(a) * 0.35 + 0.12, 0.95 + (k % 3) * 0.15, 1.02 + (k % 3) * 0.15, k % 2 ? 0x2f7a3a : 0x3f8f45); } break;
    case 'arcade': B.box(cx - 0.3, cx + 0.3, cy - 0.3, cy + 0.3, 0, 1.8, 0x1d1d3a, 0x2a2a5a); G.box(cx - 0.24, cx + 0.24, cy - 0.32, cy - 0.3, 1.05, 1.5, 0x3dd6ff); G.box(cx - 0.28, cx + 0.28, cy - 0.32, cy - 0.3, 1.6, 1.75, 0xff3d8b); B.box(cx - 0.3, cx + 0.3, cy - 0.45, cy - 0.3, 0.85, 0.95, 0x2a2a2a); break;
    case 'pool': {
      const fx0 = x0 + 0.25, fx1 = x1 - 0.25, fy0 = y0 + 0.25, fy1 = y1 - 0.25;
      B.box(fx0 - 0.1, fx1 + 0.1, fy0 - 0.1, fy1 + 0.1, 0.72, 0.86, 0x4a2a14);
      B.box(fx0, fx1, fy0, fy1, 0.86, 0.87, 0x1f6b3a);
      for (const [x, y] of [[fx0, fy0], [fx1, fy0], [fx0, fy1], [fx1, fy1]]) B.box(x - 0.08, x + 0.08, y - 0.08, y + 0.08, 0, 0.72, 0x3a1f10);
      const balls = [0xffffff, 0xffd21f, 0x1f4aff, 0xff2a2a, 0x7a1fff, 0xff8a1f, 0x1f8a3a, 0x8a1f1f, 0x111111];
      balls.forEach((b, i) => { const x = fx0 + 0.3 + (i % 5) * 0.28, y = fy0 + 0.3 + Math.floor(i / 5) * 0.35; B.box(x - 0.05, x + 0.05, y - 0.05, y + 0.05, 0.87, 0.95, b); });
      break;
    }
    case 'popcorn': B.box(cx - 0.3, cx + 0.3, cy - 0.25, cy + 0.25, 0.3, 0.85, 0xc0262b); G.box(cx - 0.26, cx + 0.26, cy - 0.22, cy + 0.22, 0.85, 1.35, 0xffe48a); B.box(cx - 0.32, cx + 0.32, cy - 0.27, cy + 0.27, 1.35, 1.45, 0xc0262b); for (const s of [-1, 1]) B.cyl(cx + s * 0.25, cy, 0.14, 0, 0.3, 0x222222, 8); break;
    case 'firepit': B.cyl(cx, cy, 0.75, 0, 0.35, 0x6a6560, 14, 0x2a2420); G.cyl(cx, cy, 0.45, 0.35, 0.4, 0xff8a2a, 10); G.cyl(cx, cy, 0.25, 0.4, 0.6, 0xffc85a, 8); break;
    case 'stage': {
      B.box(x0 + 0.05, x1 - 0.05, y0 + 0.05, y1 - 0.05, 0, 0.35, 0x2a1a12, 0x4a2a1a);
      M.cyl(cx, cy, 0.02, 0.35, 1.6, 0x222222, 14); M.cyl(cx, cy, 0.05, 1.55, 1.68, 0x888888, 8);
      B.box(x0 + 0.2, x0 + 0.6, y1 - 0.5, y1 - 0.1, 0.35, 1.0, 0x1a1a1a, 0x2a2a2a);
      G.box(x0 + 0.1, x1 - 0.1, y1 - 0.12, y1 - 0.06, 2.6, 2.7, 0xff3d8b);
      break;
    }
    case 'disco': M.cyl(cx, cy, 0.01, 2.6, 3.4, 0x888888, 4); M.cyl(cx, cy, 0.22, 2.38, 2.62, 0xdfe8f0, 12); break;
  }
}
function drawWallPiece(B, M, G, map, it) {
  const w = it.wall, at = it.at;
  B.at(); M.at(); G.at();
  switch (it.id) {
    case 'uncle': B.wall(map, w, at, -0.32, 0.32, 1.4, 2.1, 0, 0.05, 0x3a2414); B.wall(map, w, at, -0.25, 0.25, 1.47, 2.03, 0.05, 0.06, 0xc9a77a); B.wall(map, w, at, -0.08, 0.08, 1.5, 1.8, 0.06, 0.07, 0x5a3a22); B.wall(map, w, at, -0.06, 0.06, 1.8, 1.92, 0.06, 0.07, 0x8a6a4a); break;
    case 'poster': B.wall(map, w, at, -0.35, 0.35, 1.2, 2.2, 0, 0.02, 0x2a3a6a); B.wall(map, w, at, -0.3, 0.3, 1.8, 2.05, 0.02, 0.03, 0xffc83d); B.wall(map, w, at, -0.3, 0.3, 1.3, 1.45, 0.02, 0.03, 0xff5a5a); break;
    case 'pennant': for (let k = -2; k <= 2; k++) B.wall(map, w, at, k * 0.2 - 0.08, k * 0.2 + 0.08, 2.2 - Math.abs(k) * 0.03, 2.55, 0, 0.02, [0xd94f4f, 0x3d7fd9, 0xffc83d, 0x2fa89a, 0xffffff][k + 2]); break;
    case 'clock': B.wall(map, w, at, -0.28, 0.28, 2.0, 2.56, 0, 0.05, 0xc9a24a); B.wall(map, w, at, -0.22, 0.22, 2.06, 2.5, 0.05, 0.06, 0xf4f0e0); B.wall(map, w, at, -0.01, 0.01, 2.28, 2.45, 0.06, 0.07, 0x111111); break;
    case 'chalk': B.wall(map, w, at, -0.45, 0.45, 1.3, 2.2, 0, 0.04, 0x5a3a22); B.wall(map, w, at, -0.4, 0.4, 1.35, 2.15, 0.04, 0.05, 0x26302b); for (let k = 0; k < 4; k++) B.wall(map, w, at, -0.32, 0.1 + (k % 2) * 0.15, 1.95 - k * 0.15, 1.97 - k * 0.15, 0.05, 0.06, 0xf0f0e8); break;
    case 'bass': B.wall(map, w, at, -0.35, 0.35, 1.6, 2.0, 0, 0.04, 0x6b3f22); B.wall(map, w, at, -0.25, 0.18, 1.7, 1.9, 0.04, 0.12, 0x4f6b2a); B.wall(map, w, at, 0.18, 0.3, 1.66, 1.94, 0.04, 0.08, 0x3f5a22); break;
    case 'dart': B.wall(map, w, at, -0.4, 0.4, 1.3, 2.3, 0, 0.03, 0x2a1a12); B.wall(map, w, at, -0.25, 0.25, 1.55, 2.05, 0.03, 0.08, 0x111111); B.wall(map, w, at, -0.15, 0.15, 1.65, 1.95, 0.08, 0.09, 0xc0262b); B.wall(map, w, at, -0.05, 0.05, 1.75, 1.85, 0.09, 0.1, 0x1f8a3a); break;
    case 'lights': for (let k = 0; k <= 8; k++) { const u = -0.48 + k * 0.12, h = 2.7 - Math.sin(k / 8 * Math.PI) * 0.25; G.wall(map, w, at, u - 0.03, u + 0.03, h - 0.05, h + 0.02, 0.02, 0.06, [0xffd58a, 0xff9a6a, 0xfff2c0][k % 3]); } break;
    case 'mirror': B.wall(map, w, at, -0.4, 0.4, 1.3, 2.4, 0, 0.03, 0xc9a24a); M.wall(map, w, at, -0.34, 0.34, 1.36, 2.34, 0.03, 0.04, 0xb8c4cc); break;
    case 'jersey': B.wall(map, w, at, -0.4, 0.4, 1.3, 2.3, 0, 0.03, 0x1a1a1a); B.wall(map, w, at, -0.2, 0.2, 1.45, 2.0, 0.03, 0.05, 0x1f4a8a); B.wall(map, w, at, -0.32, 0.32, 1.85, 2.05, 0.03, 0.05, 0x1f4a8a); B.wall(map, w, at, -0.06, 0.06, 1.6, 1.85, 0.05, 0.06, 0xffffff); break;
    case 'tvwall': B.wall(map, w, at, -0.55, 0.55, 1.75, 2.45, 0, 0.08, 0x111111); G.wall(map, w, at, -0.48, 0.48, 1.81, 2.39, 0.08, 0.09, 0x2f7d3a); G.wall(map, w, at, -0.48, 0.48, 2.1, 2.12, 0.09, 0.1, 0xffffff); break;
    case 'beer': { const c = 0xffb03d; G.wall(map, w, at, -0.3, -0.24, 1.6, 2.2, 0.02, 0.05, c); G.wall(map, w, at, 0.12, 0.18, 1.6, 2.2, 0.02, 0.05, c); G.wall(map, w, at, -0.3, 0.18, 1.6, 1.66, 0.02, 0.05, c); G.wall(map, w, at, -0.3, 0.18, 2.14, 2.2, 0.02, 0.05, 0xffffff); G.wall(map, w, at, 0.18, 0.36, 1.8, 1.86, 0.02, 0.05, c); G.wall(map, w, at, 0.3, 0.36, 1.8, 2.0, 0.02, 0.05, c); break; }
  }
}
/* Every placed piece, baked. `skip` leaves one out (it is drawn on its own while it rises in). */
export function buildDecor(map, layout, cfg, skip) {
  setTableLevel(layout.lv && layout.lv.tables);
  const group = new THREE.Group();
  const B = new Batch(), M = new Batch(), G = new Batch();
  for (const it of layout.items) {
    if (it.uid === skip) continue;
    const def = cfg.items[it.id]; if (!def) continue;
    if (it.gx != null) drawFloorPiece(B, M, G, it, def); else drawWallPiece(B, M, G, map, it);
  }
  const mats = [pixelSurface(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 })), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.14, metalness: 0.95 }), new THREE.MeshBasicMaterial({ vertexColors: true })];
  [B, M, G].forEach((b, i) => { if (!b.p.length) return; const m = b.mesh(mats[i]); m.castShadow = i < 2; m.receiveShadow = i === 0; group.add(m); });
  /* a few lights for pieces that make their own: the fire pit, the mirror ball, the arcade */
  for (const it of layout.items) {
    if (it.uid === skip || it.gx == null) continue;
    const def = cfg.items[it.id], c = cellsOf(def, it);
    if (it.id === 'firepit') { const g = glow(0xff8a2a, 2.2, 0.7); g.position.set(W(c.cx), 0.7, Zof(c.cy)); g.userData.flicker = true; group.add(g); }
    if (it.id === 'arcade') { const g = glow(0x3dd6ff, 1.2, 0.45); g.position.set(W(c.cx), 1.3, Zof(c.cy - 0.4)); group.add(g); }
    if (it.id === 'disco') { const g = glow(0xffffff, 1.4, 0.5); g.position.set(W(c.cx), 2.5, Zof(c.cy)); g.userData.spin = true; group.add(g); }
  }
  return group;
}
/* One piece on its own, for the rise-in and the ghost while placing. */
export function buildPiece(map, it, cfg, ghostColor) {
  const B = new Batch(), M = new Batch(), G = new Batch();
  const def = cfg.items[it.id];
  if (it.gx != null) drawFloorPiece(B, M, G, it, def); else drawWallPiece(B, M, G, map, it);
  const group = new THREE.Group();
  const mats = ghostColor != null
    ? [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: ghostColor, transparent: true, opacity: 0.55, depthWrite: false }))
    : [pixelSurface(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 })), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.14, metalness: 0.95 }), new THREE.MeshBasicMaterial({ vertexColors: true })];
  [B, M, G].forEach((b, i) => { if (b.p.length) group.add(b.mesh(mats[i])); });
  return group;
}

/* ---------------------------------------------------------------- what the regulars left, and the coaster board
   (the owner's cozy plan: a keepsake "that hangs on your wall", and coasters "on a board on the wall"). Both hang by
   themselves on the wall behind the bar, the one wall that is on every screen: the keepsakes in a row over the back
   shelf, each over the stool of whoever left it, and the board in the corner past the shelf's end. Flat shapes on the
   wall in one batch, so all of it is one draw call. `u` runs along the wall (right as you look at it), `v` is up. */
const KEEPS = {
  glove: (q) => { q.poly([[-.2, -.02], [-.15, -.17], [-.02, -.23], [.12, -.19], [.21, -.05], [.2, .05], [.12, .02], [-.12, .04]], .05, 0xa8622c); for (const [u, h] of [[-.17, .1], [-.085, .2], [.005, .215], [.095, .17]]) q.slab(u - .036, u + .036, -.05, h, .05, .075, 0xb06a32); q.slab(.13, .2, -.06, .09, .05, .075, 0x9a5826); q.disc(.02, -.07, .085, .08, 0xfff3df); q.rect(-.02, -.008, -.12, -.02, .084, 0xd8302a); q.rect(.048, .06, -.12, -.02, .084, 0xd8302a); },
  dart: (q) => { for (const [r, c, d] of [[.25, 0x1a1412, .05], [.215, 0xf6e7c0, .055], [.16, 0x1f8a3a, .06], [.11, 0xf6e7c0, .065], [.055, 0xc0262b, .07]]) q.disc(0, 0, r, d, c, 20); q.poly([[-.012, 0], [.012, -.02], [.17, .13], [.145, .155]], .09, 0xffd24a); q.poly([[.12, .13], [.16, .11], [.27, .2], [.2, .26]], .095, 0xb59ad6); },
  plate: (q) => { q.slab(-.28, .28, -.14, .14, .04, .06, 0xf6f0dc); q.rect(-.255, .255, -.115, .115, .064, 0x24508f); const w = 0xfff3df, L = (u0, u1, v0, v1) => q.rect(u0, u1, v0, v1, .068, w); L(-.2, -.17, -.08, .08); L(-.11, -.08, -.08, .08); L(-.2, -.08, .05, .08); L(-.2, -.08, -.02, .008); L(-.03, 0, -.08, .08); L(-.03, .07, -.08, -.05); L(.12, .15, -.08, .08); },
  guitar: (q) => { q.poly([[.02, .02], [.05, -.01], [.22, .2], [.19, .225]], .06, 0x5a3420); q.poly([[.175, .2], [.215, .165], [.275, .235], [.235, .275]], .065, 0x2a1a12); q.disc(-.03, -.03, .115, .07, 0xd98a3a); q.disc(-.12, -.12, .14, .07, 0xd98a3a); q.disc(-.055, -.055, .046, .075, 0x3a2014); q.poly([[-.17, -.155], [-.155, -.17], [.2, .2], [.19, .21]], .08, 0xfff3df); },
  wheel: (q) => { for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4, c = Math.cos(a), s = Math.sin(a), w = .02, r = .26; q.poly([[-c * r + s * w, -s * r - c * w], [c * r + s * w, s * r - c * w], [c * r - s * w, s * r + c * w], [-c * r - s * w, -s * r + c * w]], .055, 0x9a6a38); } q.ring(0, 0, .125, .18, .07, 0xb87a42); q.disc(0, 0, .055, .08, 0xffd24a); },
  shoe: (q) => { q.ring(0, .02, .13, .22, .06, 0xb4bcc2, -.9, Math.PI + .9); for (let k = 0; k < 6; k++) { const a = -.6 + k * (Math.PI + 1.2) / 5; q.disc(Math.cos(a) * .175, .02 + Math.sin(a) * .175, .017, .065, 0x1a1412, 6); } },
  page: (q) => { q.slab(-.2, .2, -.25, .25, .04, .065, 0xc99a4a); q.rect(-.17, .17, -.22, .22, .07, 0xf6f0dc); q.rect(-.14, .14, .11, .185, .075, 0x1a1412); q.rect(-.14, 0, -.05, .08, .075, 0x8a7a68); for (let k = 0; k < 3; k++) q.rect(.03, .14, .045 - k * .045, .06 - k * .045, .075, 0x8a7a68); for (let k = 0; k < 3; k++) q.rect(-.14, .14 - k * .03, -.1 - k * .045, -.085 - k * .045, .075, 0x8a7a68); },
  record: (q) => { q.slab(-.23, .23, -.23, .23, .04, .06, 0x1a1412); q.disc(0, 0, .2, .065, 0xffc83d, 22); q.ring(0, 0, .15, .158, .07, 0xb87a18); q.ring(0, 0, .11, .118, .07, 0xb87a18); q.disc(0, 0, .065, .07, 0xc0262b); q.disc(0, 0, .016, .075, 0x1a1412, 6); },
};
/* where each keepsake hangs along the wall: over its stool's place in the row, north to south */
export const keepAt = (map, i) => { const a = 12.35, b = map.counter.y0 + 0.75; return a - (a - b) * i / 7; };
/* `mem` is { keeps: [regular ids], coasters: [colours or null, one a coaster there is] }; `only` builds one keepsake alone */
export function buildMemory(map, cfg, mem, only) {
  const B = new Batch(), X0 = W(-0.2), group = new THREE.Group(), ids = Object.keys(cfg.regulars.list);
  const pen = (y, v0, k = 1) => {
    const Z = Zof(y), P = (u, v, d) => [X0 + d, v0 + v * k, Z - u * k];
    const q = {
      poly: (pts, d, col) => { let A = 0; pts.forEach(([u, v], i) => { const [a, b] = pts[(i + 1) % pts.length]; A += u * b - a * v; }); const L = A < 0 ? pts.slice().reverse() : pts; for (let i = 1; i < L.length - 1; i++) B.tri(P(...L[0], d), P(...L[i], d), P(...L[i + 1], d), col); },
      rect: (u0, u1, v0, v1, d, col) => B.quad(P(u0, v0, d), P(u1, v0, d), P(u1, v1, d), P(u0, v1, d), col),
      disc: (u, v, r, d, col, n = 14) => { for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU; B.tri(P(u, v, d), P(u + Math.cos(a) * r, v + Math.sin(a) * r, d), P(u + Math.cos(b) * r, v + Math.sin(b) * r, d), col); } },
      ring: (u, v, r0, r1, d, col, a0 = 0, a1 = TAU) => { const n = 20; for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n, b = a0 + (a1 - a0) * (k + 1) / n, at = (r, t) => P(u + Math.cos(t) * r, v + Math.sin(t) * r, d); B.quad(at(r0, a), at(r1, a), at(r1, b), at(r0, b), col); } },
      /* a flat box: its face, its top and its south end, the three sides the camera can see */
      slab: (u0, u1, v0, v1, d0, d1, col) => { q.rect(u0, u1, v0, v1, d1, col); B.quad(P(u0, v1, d1), P(u1, v1, d1), P(u1, v1, d0), P(u0, v1, d0), col); B.quad(P(u0, v0, d0), P(u0, v0, d1), P(u0, v1, d1), P(u0, v1, d0), col); },
    };
    return q;
  };
  for (const id of mem.keeps) {
    if (only && only !== id) continue;
    const q = pen(keepAt(map, ids.indexOf(id)), 2.96, 1.24), r = cfg.regulars.list[id];
    q.slab(-0.36, 0.36, -0.33, 0.33, 0, 0.03, 0x2e1a10); q.rect(-0.33, 0.33, -0.3, 0.3, 0.034, 0x6b4226); q.rect(-0.09, 0.09, -0.295, -0.255, 0.04, 0xd8b24a);
    KEEPS[r.keep.id](q);
  }
  if (!only && mem.coasters.some(c => c)) {
    /* the board: cork in a wood frame, a place for every coaster there is, the ones you have in their colours */
    const q = pen(13.68, 2.42), n = mem.coasters.length, cols = 7, rows = Math.ceil(n / cols), cw = 0.158, ch = 0.158, w = cols * cw / 2 + 0.04, h = rows * ch / 2 + 0.04;
    q.slab(-w - 0.06, w + 0.06, -h - 0.06, h + 0.06, 0, 0.05, 0x3a2014); q.rect(-w, w, -h, h, 0.054, 0xb98a56);
    mem.coasters.forEach((c, i) => {
      const u = (i % cols - (cols - 1) / 2) * cw, v = ((rows - 1) / 2 - Math.floor(i / cols)) * ch;
      if (!c) { q.disc(u, v, 0.05, 0.057, 0xa57847, 10); return; }
      q.disc(u, v, 0.074, 0.062, 0xf3e2ba, 14); q.disc(u, v, 0.057, 0.067, c[0], 12); q.disc(u, v, 0.026, 0.072, c[1], 8);
    });
  }
  if (!B.p.length) return group;
  const m = B.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, emissive: 0xffffff, emissiveIntensity: 0 }));
  m.receiveShadow = true; group.add(m);
  return group;
}
