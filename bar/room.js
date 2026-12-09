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
import { cellsOf } from './map.js?v=18';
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

/* A TAP on the bar: a chrome column and arm, a nozzle over the drip line, and a lacquered handle in the drink's
   colour with a gold band. Used for the two starting taps and the third. */
const tapParts = { col: new THREE.CylinderGeometry(0.045, 0.055, 0.4, 20), arm: new THREE.CylinderGeometry(0.03, 0.03, 0.15, 16), noz: new THREE.CylinderGeometry(0.022, 0.028, 0.08, 16), collar: new THREE.CylinderGeometry(0.04, 0.045, 0.05, 20), band: new THREE.TorusGeometry(0.043, 0.008, 8, 24), handle: handleGeometry() };
const gold = new THREE.MeshStandardMaterial({ color: 0xffb43d, metalness: 0.7, roughness: 0.25 });
export function tapTower(x, y, color, chromeMat) {
  const g = new THREE.Group(), X = W(x), Z = Zof(y);
  const put = (geo, mat, px, py, rz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, Z); if (rz) m.rotation.z = rz; m.castShadow = true; g.add(m); return m; };
  put(tapParts.col, chromeMat, X + 0.17, 1.3);
  put(tapParts.arm, chromeMat, X + 0.1, 1.5, Math.PI / 2);
  put(tapParts.noz, chromeMat, X + 0.035, 1.46);
  put(tapParts.collar, chromeMat, X + 0.06, 1.545);
  const h = put(tapParts.handle, lacquer({ color }), X + 0.06, 1.57); h.scale.set(0.32, 0.3, 0.32);
  const b = put(tapParts.band, gold, X + 0.06, 1.57 + 0.3 * 0.88); b.rotation.x = Math.PI / 2;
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
  const padd = (id, ...os) => { for (const o of os) { o.userData.piece = id; group.add(o); } return os[0]; };
  const st = layout.styles, W8 = map.w;
  const flat = pixelSurface(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.66, metalness: 0.05 }));
  const shiny = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.14, metalness: 0.95 });
  const varnish = pixelSurface(lacquer({ vertexColors: true, roughness: 0.42 }));
  const bottleGlass = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.9 });
  const chromeMat = chrome();
  const out = { group, mats: [flat, shiny, varnish, bottleGlass, chromeMat] };

  /* the floor, the patio's pavers */
  const fw = W8 + 0.4, floor = new THREE.Mesh(new THREE.PlaneGeometry(fw, 14.4), new THREE.MeshStandardMaterial({ map: surfTex('floor', st.floor, [fw / 2 / K, 7.2 / K]), roughness: 0.38, metalness: 0.05 }));
  floor.scale.set(1 / K, 1 / K, 1); floor.rotation.x = -Math.PI / 2; floor.position.set(W(fw / 2), 0, Zof(7)); floor.receiveShadow = true; group.add(floor);
  /* the sidewalk in front of the door, below the cutaway south wall */
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(fw + (map.patio ? 4.8 : 0), 2.4), new THREE.MeshStandardMaterial({ color: 0x3a3836, roughness: 0.95 }));
  walk.scale.set(1 / K, 1 / K, 1); walk.rotation.x = -Math.PI / 2; walk.position.set(W((fw + (map.patio ? 4.8 : 0)) / 2), -0.01, Zof(-1.2)); group.add(walk);
  const wallH = 3.4, wt = surfTex('walls', st.walls, [Math.max(2, fw / 2) / K, 2]);
  const wallMat = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.9 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(fw, wallH), wallMat); back.scale.x = 1 / K; back.position.set(W(fw / 2), wallH / 2, Zof(14.2)); back.receiveShadow = true; group.add(back);
  const sideTex = surfTex('walls', st.walls, [6 / K, 2]);
  const sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.9 });
  const west = new THREE.Mesh(new THREE.PlaneGeometry(14.4, wallH), sideMat); west.scale.x = 1 / K; west.rotation.y = Math.PI / 2; west.position.set(W(-0.2), wallH / 2, Zof(7)); group.add(west);
  /* the east wall, with a wide opening to the patio when there is one */
  const eastPart = (y0, y1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(y1 - y0, wallH), sideMat); m.scale.x = 1 / K; m.rotation.y = -Math.PI / 2; m.position.set(W(W8 + 0.2), wallH / 2, Zof((y0 + y1) / 2)); m.receiveShadow = true; group.add(m); };
  if (map.patio) { eastPart(-0.2, 6.2); eastPart(9.8, 14.2); const lintel = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.7), sideMat); lintel.scale.x = 1 / K; lintel.rotation.y = -Math.PI / 2; lintel.position.set(W(W8 + 0.2), wallH - 0.35, Zof(8)); group.add(lintel); }
  else eastPart(-0.2, 14.2);

  const B = new Batch(), M = new Batch(), G = new Batch(), T = new Batch(), Bt = new Batch();
  const cn = map.counter, S = map.stations;
  const [topCol, topMetal] = LOOK.bartop[st.bartop] || LOOK.bartop.walnut;
  /* the bar: a wooden front, a top that overhangs, a brass foot rail, the south end wrapping to the wall */
  B.box(cn.x0, cn.x1, cn.y0, cn.y1, 0, 1.02, 0x6b3f22);
  const topBatch = topMetal > 0.5 ? M : T;
  topBatch.tag('bartop').box(cn.x0 - 0.08, cn.x1 + 0.18, cn.y0 - 0.12, cn.y1 + 0.12, 1.02, 1.1, topCol); topBatch.tag();
  for (let y = cn.y0 + 0.4; y < cn.y1; y += 0.8) B.box(cn.x1 - 0.02, cn.x1 + 0.02, y, y + 0.04, 0.1, 1.0, 0x5e3a22);
  M.box(cn.x1 + 0.22, cn.x1 + 0.27, cn.y0, cn.y1, 0.22, 0.27, 0xc99a4a);
  /* the back bar, its mirror and its bottles */
  B.tag('shelf'); M.tag('shelf');
  B.box(0.0, 0.62, cn.y0, 13.0, 0, 0.95, 0x4a2c1c, 0x2a1a12);
  B.box(0.0, 0.32, cn.y0, 13.0, 1.4, 1.45, 0x5e3a22);
  B.box(0.0, 0.32, cn.y0, 13.0, 1.95, 2.0, 0x5e3a22);
  M.box(-0.05, 0.02, cn.y0 + 0.2, 12.8, 1.0, 2.6, 0x88939a);
  B.tag(); M.tag();
  /* the bottles on it are your stock (bottles.js, placed by render.js): a new pub's shelves are bare */
  /* the stations: ice bin, taps, the speed rail, the sink, the register and the phone */
  B.box(1.95, 2.1, S.ice.y - 0.45, S.ice.y + 0.45, 0, 0.9, 0x9aa1a6);
  B.box(cn.x0 + 0.02, cn.x0 + 0.5, S.ice.y - 0.4, S.ice.y + 0.4, 0.98, 1.12, 0xe9f4fa, 0xf4fbff);
  for (const id of ['tap0', 'tap1']) padd('taps', tapTower(cn.x0, S[id].y, new THREE.Color(cfg.drinks[S[id].drink].color), chromeMat));
  M.tag('taps').box(cn.x0 + 0.06, cn.x0 + 0.3, S.tap0.y - 0.12, S.tap1.y + 0.12, 1.02, 1.11, 0x8a9298); M.tag();   // the drip tray under them
  B.box(cn.x0 + 0.05, cn.x0 + 0.35, S.shot.y - 0.5, S.shot.y + 0.5, 0.85, 0.98, 0x5a5f64);
  /* THE GLASS WASHER under the bar at its station: a steel box with a door, and a rack on top */
  B.tag('washer'); M.tag('washer');
  M.box(cn.x0 + 0.02, cn.x0 + 0.6, S.wash.y - 0.3, S.wash.y + 0.3, 0.98, 1.0, 0xa9b0b5);
  B.box(0.62, 1.05, S.wash.y - 0.3, S.wash.y + 0.3, 0, 0.85, 0x8a9298, 0x9aa2a8);
  M.box(0.98, 1.06, S.wash.y - 0.26, S.wash.y + 0.26, 0.5, 0.53, 0xc7ccd1);
  B.tag(); M.tag();
  M.box(cn.x0 + 0.02, cn.x0 + 0.55, S.sink.y - 0.4, S.sink.y + 0.4, 1.0, 1.1, 0xa9b0b5);
  M.cyl(cn.x0 + 0.3, S.sink.y + 0.25, 0.025, 1.1, 1.45, 0xc7ccd1, 14);
  B.box(cn.x0 + 0.05, cn.x0 + 0.6, S.phone.y - 0.35, S.phone.y + 0.35, 1.1, 1.45, 0x2a2a2a, 0x3a3a3a);
  B.box(0.05, 0.45, S.phone.y - 0.15, S.phone.y + 0.15, 1.6, 1.85, 0x111111);
  /* stools: chrome posts; the seats are their own mesh so the vinyl can be any colour or pattern */
  M.tag('stools');
  for (const y of map.stools) { M.cyl(map.stoolX, y, 0.05, 0, 0.72, 0xc7ccd1, 14); M.cyl(map.stoolX, y, 0.22, 0.02, 0.05, 0xc7ccd1, 20); }
  M.tag();
  const seatGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.1, 28);
  const seatMat = st.stools === 'leopard' ? new THREE.MeshStandardMaterial({ map: leopardTex, roughness: 0.6 }) : lacquer({ color: LOOK.stools[st.stools] || LOOK.stools.red, roughness: 0.4, clearcoat: 0.7 });
  const seats = new THREE.InstancedMesh(seatGeo, seatMat, map.stools.length);
  const m4 = new THREE.Matrix4();
  map.stools.forEach((y, i) => { m4.makeTranslation(W(map.stoolX), 0.77, Zof(y)); seats.setMatrixAt(i, m4); });
  seats.castShadow = true; padd('stools', seats);
  /* the door: a frame and a mat in the cutaway south wall, and the sidewalk sign */
  B.at(map.doorIn[0], -0.05); B.tag('door');
  B.box(map.doorIn[0] - 0.75, map.doorIn[0] - 0.6, -0.15, 0.05, 0, 2.3, 0x3a2416);
  B.box(map.doorIn[0] + 0.6, map.doorIn[0] + 0.75, -0.15, 0.05, 0, 2.3, 0x3a2416);
  B.box(map.doorIn[0] - 0.75, map.doorIn[0] + 0.75, -0.15, 0.05, 2.3, 2.45, 0x3a2416);
  B.at(); B.tag();
  B.box(map.doorIn[0] - 0.5, map.doorIn[0] + 0.5, 0.2, 0.9, 0, 0.02, 0x2a2a2a);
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
  const cut = (b) => opt.only || opt.skip ? b.part(keep) : b;
  const bm = cut(B).mesh(flat), mm = cut(M).mesh(shiny);
  bm.castShadow = mm.castShadow = true; bm.receiveShadow = mm.receiveShadow = true;
  if (opt.only) bm.userData.piece = mm.userData.piece = opt.only;
  group.add(bm, mm);
  for (const [b, mat] of [[T, varnish], [Bt, bottleGlass]]) if (cut(b).p.length) { const m = cut(b).mesh(mat); m.castShadow = true; m.receiveShadow = b === T; if (opt.only) m.userData.piece = opt.only; group.add(m); }
  if (G.p.length) group.add(G.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })));
  /* the windows on the east wall: night outside, headlights sweeping by */
  const winMat = new THREE.MeshBasicMaterial({ color: 0x0d1c33 });
  out.wins = [];
  for (const y of map.patio ? [3.2, 12] : [5.5, 9.5]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.3), winMat); w.rotation.y = -Math.PI / 2; w.position.set(W(W8 + 0.15), 1.9, Zof(y)); group.add(w);
    const sweep = glow(0xfff2c8, 1.1, 0); sweep.position.set(W(W8 + 0.1), 1.7, Zof(y)); group.add(sweep); out.wins.push({ y, sweep });
  }
  /* the pendants over the bar, one every three and a bit metres */
  const shadeMat = lacquer({ color: LOOK.lamps[st.lamps] || LOOK.lamps.green, roughness: 0.4, metalness: st.lamps === 'copper' ? 0.85 : 0.2, side: THREE.DoubleSide, emissive: st.lamps === 'milk' ? 0x8a7a5a : 0x000000 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe0a8 });
  out.pendants = [];
  for (const y of map.barExt ? [3.2, 6.4, 9.4, 12.0] : [4.6, 8.0, 11.4]) {
    const L = new THREE.PointLight(0xffa860, 7, 7.5, 1.4); L.position.set(W(2.5), 2.55, Zof(y)); group.add(L);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.3, 28, 1, true), shadeMat); shade.position.set(W(2.5), 2.75, Zof(y)); padd('lamps', shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), bulbMat); bulb.position.set(W(2.5), 2.6, Zof(y)); padd('lamps', bulb);
    const g = glow(0xffb060, 1.6, 0.55); g.position.set(W(2.5), 2.5, Zof(y)); padd('lamps', g);
    out.pendants.push(L);
  }
  /* a lamp over each bay of floor the pub has grown into, so the new room is as warm as the old one */
  for (let x = 10; x < W8; x += 4) for (const y of [4.5, 10]) {
    const L = new THREE.PointLight(0xffa860, 6, 8, 1.4); L.position.set(W(x), 2.55, Zof(y)); group.add(L);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.3, 28, 1, true), shadeMat); shade.position.set(W(x), 2.75, Zof(y)); padd('lamps', shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), bulbMat); bulb.position.set(W(x), 2.6, Zof(y)); padd('lamps', bulb);
    const g = glow(0xffb060, 1.6, 0.55); g.position.set(W(x), 2.5, Zof(y)); padd('lamps', g);
  }
  /* the neon on the back wall: the bar's name, in the colour chosen */
  const nc = '#' + new THREE.Color(LOOK.neon[st.neon] || LOOK.neon.pink).getHexString();
  const name = (layout.name || 'The Corner Tap').toUpperCase();
  const neonTex = canvasTex(512, 128, (g, w, h) => {
    const size = Math.min(52, Math.floor(900 / Math.max(8, name.length)));
    g.font = '900 ' + size + 'px "Arial Rounded MT Bold", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (st.neon === 'rainbow') { const gr = g.createLinearGradient(40, 0, w - 40, 0); ['#ff3d8b', '#ffc83d', '#3dff8b', '#3db8ff', '#b03dff'].forEach((c, i) => gr.addColorStop(i / 4, c)); g.strokeStyle = gr; g.shadowColor = '#ffffff'; }
    else { g.strokeStyle = nc; g.shadowColor = nc; }
    g.shadowBlur = 24; g.lineWidth = 6; g.strokeText(name, w / 2, h / 2); g.strokeText(name, w / 2, h / 2);
    g.shadowBlur = 4; g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1.2; g.strokeText(name, w / 2, h / 2);
  });
  out.neon = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  out.neon.position.set(W(2.6), 2.75, Zof(14.15)); group.add(out.neon);
  out.neonLight = new THREE.PointLight(LOOK.neon[st.neon] || LOOK.neon.pink, 3, 6, 1.5); out.neonLight.position.set(W(2.6), 2.6, Zof(13.5)); group.add(out.neonLight);
  out.rainbow = st.neon === 'rainbow';
  /* THE PUB SIGN (the owner, 2026-12-03: "a little bit more of a pub feel"): the name painted in gold on a
     dark green board, hung from an iron bracket by the door, the way a pub's name hangs over its street */
  const signTex = canvasTex(512, 240, (g, w, h) => {
    g.fillStyle = '#1d3a2a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c9a24a'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); g.lineWidth = 2; g.strokeRect(20, 20, w - 40, h - 40);
    /* THE NAME FITS THE BOARD (the owner, 2026-12-09: "The name gets cut off on the bar sign"): a long name breaks into two
       lines at the space nearest its middle, and the letters shrink until the widest line is inside the gold border */
    const words = name.split(' '); let lines = [name];
    if (name.length > 11 && words.length > 1) {
      let best = 1; for (let k = 1; k < words.length; k++) if (Math.abs(words.slice(0, k).join(' ').length - name.length / 2) < Math.abs(words.slice(0, best).join(' ').length - name.length / 2)) best = k;
      lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = lines.length > 1 ? 84 : 96;
    for (; size > 14; size -= 2) { g.font = '700 ' + size + 'px Georgia, "Times New Roman", serif'; if (Math.max(...lines.map(l => g.measureText(l).width)) <= w - 72) break; }
    lines.forEach((l, k) => { const y = h / 2 + (k - (lines.length - 1) / 2) * size * 1.08; g.fillStyle = '#3a2a10'; g.fillText(l, w / 2 + 2, y + 3); g.fillStyle = '#e8c56a'; g.fillText(l, w / 2, y); });
  });
  const sx = W(map.doorIn[0] - 1.9), sz = Zof(0.55);
  /* THE SIGNS BELONG TO THE BUILDING (the owner, 2026-12-09: "they need to be at the right perspective and angle to fit into
     the scene"). Turned to the camera they read well but floated like stickers. So each lies on one of the room's own axes,
     as every wall does: the name hangs out from the front wall on its bracket, the way a pub's sign hangs over the street,
     and OPEN sits square in the wall over the door. They are big enough to read at that slant. */
  const hang = (x, y, z, turn, id) => { const G = new THREE.Group(); G.rotation.y = turn; G.position.set(x, y, z); return padd(id, G); };
  const nameG = hang(sx, 2.75, sz, Math.PI / 2, 'door');
  const sign = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.17, 0.06), [0, 0, 0, 0, 1, 1].map(k => k ? new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0.45, roughness: 0.6 }) : new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: 0.7 })));
  nameG.add(sign);
  const iron = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.6, roughness: 0.5 });
  for (const dx of [-0.95, 0.95]) { const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 6), iron); ch.position.set(dx, 0.73, 0); nameG.add(ch); }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.05, 0.05), iron); bar.position.set(0, 0.88, 0); nameG.add(bar);
  const signLamp = glow(0xffc070, 1.2, 0.35); signLamp.position.set(0, 0.3, 0.3); nameG.add(signLamp);
  /* OPEN, over the door (the owner, 2026-12-09: "I want the open sign to look like a true open sign"): the neon sign every
     bar has in its window. A black board in a frame, OPEN in red tube and a blue tube round it. The tubes are there, cold and
     grey, when the pub is shut; flipping the sign lights them (`openSign` is the lit layer, faded in by the renderer). */
  const openArt = (lit) => canvasTex(512, 224, (g, w, h) => {
    const tube = (col, glowCol, lw, path) => { g.lineJoin = g.lineCap = 'round'; if (lit) { g.shadowColor = glowCol; g.shadowBlur = 5; } g.strokeStyle = lit ? glowCol : '#3b3b40'; g.lineWidth = lw + (lit ? 6 : 0); path(); if (lit) { g.shadowBlur = 0; g.strokeStyle = col; g.lineWidth = lw * 0.45; path(); } };
    if (!lit) { g.fillStyle = '#0b0b0d'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a2a2e'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); }
    tube('#5aa2ff', '#1f5cff', 12, () => { g.beginPath(); g.roundRect(22, 22, w - 44, h - 44, 44); g.stroke(); });
    /* the letters are bent tube, one line each, the way a real neon OPEN is made (the owner's reference photos, 2026-12-09):
       red glass on a black board with a blue tube round it. No font: a font's outline closes up at this size. */
    const T = 56, Bt = 170, M = (T + Bt) / 2, X = [72, 172, 272, 366];
    tube('#ff8a5c', '#ff2a12', 13, () => {
      g.beginPath();
      g.ellipse(X[0] + 37, M, 37, (Bt - T) / 2, 0, 0, Math.PI * 2);
      g.moveTo(X[1], Bt); g.lineTo(X[1], T); g.lineTo(X[1] + 40, T); g.bezierCurveTo(X[1] + 84, T, X[1] + 84, M + 4, X[1] + 40, M + 4); g.lineTo(X[1], M + 4);
      g.moveTo(X[2] + 68, T); g.lineTo(X[2], T); g.lineTo(X[2], Bt); g.lineTo(X[2] + 68, Bt); g.moveTo(X[2], M); g.lineTo(X[2] + 54, M);
      g.moveTo(X[3], Bt); g.lineTo(X[3], T); g.lineTo(X[3] + 72, Bt); g.lineTo(X[3] + 72, T);
      g.stroke();
    });
  });
  const openG = hang(W(map.doorIn[0]), 2.86, Zof(-0.05), 0, 'open');
  const openBoard = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.65, 0.06), /* unlit on purpose: a shiny black board picks up the studio's reflections and goes grey */
    [0, 0, 0, 0, 1, 1].map(k => k ? new THREE.MeshBasicMaterial({ map: openArt(false) }) : new THREE.MeshBasicMaterial({ color: 0x0b0b0d })));
  openG.add(openBoard);
  for (const dx of [-0.55, 0.55]) { const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.16, 6), iron); ch.position.set(dx * 0.7, 0.4, 0); openG.add(ch); }
  out.openSign = new THREE.Group();
  for (const dz of [0.035, -0.035]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.65), new THREE.MeshBasicMaterial({ map: openArt(true), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, toneMapped: false })); m.position.z = dz; if (dz < 0) m.rotation.y = Math.PI; out.openSign.add(m); }
  openG.add(out.openSign);
  /* a lamp inside the door, over where the line waits: the lamps over the bar do not reach this far */
  { const L = new THREE.PointLight(0xffb878, 5, 5.5, 1.4); L.position.set(W(map.doorIn[0] - 1.2), 2.3, Zof(0.15)); group.add(L); }
  out.openGlow = glow(0xff5a4a, 1.4, 0); out.openGlow.position.set(0, 0, 0.15); openG.add(out.openGlow);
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
function drawFloorPieceAt(B, M, G, it, c, x0, x1, y0, y1, cx, cy) {
  const wood = 0x5a3420, dark = 0x2a1a12, chair = (x, y) => { B.box(x - 0.2, x + 0.2, y - 0.2, y + 0.2, 0.44, 0.5, 0x6b3f22); for (const [a, b] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) B.box(x + a - 0.02, x + a + 0.02, y + b - 0.02, y + b + 0.02, 0, 0.44, dark); };
  switch (it.id) {
    case 'table2': case 'table4': {
      const inset = 0.42;
      B.box(x0 + inset, x1 - inset, y0 + inset, y1 - inset, 0.74, 0.8, wood, 0x6b3f22);
      M.cyl(cx, cy, 0.05, 0, 0.74, 0x222222, 14);
      if (it.id === 'table2') { if (c.cw >= c.cd) { chair(x0 + 0.3, cy); chair(x1 - 0.3, cy); } else { chair(cx, y0 + 0.3); chair(cx, y1 - 0.3); } }
      else { chair(x0 + 0.25, cy); chair(x1 - 0.25, cy); chair(cx, y0 + 0.25); chair(cx, y1 - 0.25); }
      break;
    }
    case 'hightop': M.cyl(cx, cy, 0.05, 0, 1.05, 0x1a1412, 14); B.cyl(cx, cy, 0.36, 1.05, 1.1, 0x3a1f12, 14); break;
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
