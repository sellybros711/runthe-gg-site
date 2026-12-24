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
import * as THREE from './three.min.js?v=1';
import { cellsOf } from './map.js?v=32';
import { chrome, lacquer, handleGeometry, pixelSurface } from './look.js?v=11';
import { K, W, Zof, Prop, thinShadow, WOOD, PLAIN, CROSS, CLOTH, STONE } from './props.js?v=33';
import { late } from './late.js?v=1';
import { sheet } from './art.js?v=26';
import { drawPiece, setTableLevel, bulbString } from './pieces.js?v=33';

/* the bench's things, for the files that have always had them from here */
/* THE PIECES THAT COME LATER (`pieces2.js`, with its own half of the painted sheet): a new pub has none, so it does not load them.
   One that has any waits for them behind the loading screen (main.js). Everyone else gets them once the pub is up and quiet, or when
   the shop opens. What has finishes (`styles`) is one of them. */
let NEW = null, coming = null, held = false;
export const isLate = (def) => !!(def && def.styles);
/* `held`: they are here and not set out yet. While the home is up nothing in the room changes behind the glass (main.js `goIn`) */
export const holdNew = (on) => { held = !!on; };
export const newModels = (any) => (held && !any ? null : NEW);
export const lateHeld = () => held;
export function loadNew() { if (!coming) { late('./art2.js?v=24'); coming = late('./pieces2.js?v=24').then((N) => (NEW = N)); } return coming; }

export { K, W, Zof, Prop, thinShadow, WOOD, PLAIN, CLOTH, setTableLevel };
const TAU = Math.PI * 2, Q = Math.PI / 2;

export const LOOK = {
  bartop: { walnut: [0x3a1f12, 0], oak: [0x9a6a3a, 0], zinc: [0x9aa4a8, 0.8], marble: [0xe8e4dc, 0.1], copper: [0xb8673a, 0.85] },
  stools: { red: 0xa8262b, black: 0x1c1c1c, green: 0x1f6b3a, blue: 0x24508f, leopard: 0xc99a4f },
  neon: { amber: 0xffa040, pink: 0xff3d8b, blue: 0x3db8ff, green: 0x3dff8b, gold: 0xffc83d, rainbow: 0xff3d8b },
  lamps: { green: 0x1e3a2a, copper: 0xb8673a, red: 0x8a1f1f, milk: 0xf2efe6 },
};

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
const turned = (p, n) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n);
const tapParts = { col: turned([[0.088, -0.2], [0.088, -0.188], [0.07, -0.178], [0.056, -0.15], [0.05, -0.06], [0.046, 0.12], [0.056, 0.128], [0.056, 0.15], [0.046, 0.158], [0.048, 0.19], [0.036, 0.212], [0, 0.224]], 11), arm: new THREE.CylinderGeometry(0.03, 0.03, 0.15, 10), noz: turned([[0.017, -0.05], [0.021, -0.05], [0.024, -0.01], [0.03, 0.0], [0.03, 0.02], [0.024, 0.045]], 12), collar: new THREE.CylinderGeometry(0.04, 0.045, 0.05, 12), band: new THREE.TorusGeometry(0.043, 0.008, 5, 14), handle: handleGeometry(14) };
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

/* ---------------------------------------------------------------- the shell */
/* `opt` is for the upgrade moment (`render.js` `leveled`): `skip` builds the room without one piece, `only` returns that
   piece alone, and `lv` overrides a piece's level, so the old one can stand in the room while the new one is on its way. */
export function buildRoom(map, layout, cfg, opt = {}) {
  const group = new THREE.Group();
  const lvOf = (id) => opt.lv && opt.lv[id] != null ? opt.lv[id] : Math.max(1, (layout.lv && layout.lv[id]) | 0);
  const keep = (t) => opt.only ? t === opt.only : !(opt.skip && t === opt.skip);
  const BR = 0xc99a4a, GD = 0xffc83d, STEEL = 0xc7ccd1, dim = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
  /* a texture painted for this one build (a sign): the renderer frees it with the room */
  const temp = (t) => { t.userData.temp = true; return t; };
  const padd = (id, ...os) => { for (const o of os) { o.userData.piece = id; group.add(o); } return os[0]; };
  const st = layout.styles, W8 = map.w;
  const flat = painted({ roughness: 0.66, metalness: 0.05 }), shiny = polished(), varnish = pixelSurface(lacquer({ vertexColors: true, map: sheet(canvasTex), roughness: 0.42 }));
  const chromeMat = chrome();
  const out = { group, mats: [flat, shiny, varnish, chromeMat] };

  /* the floor, the patio's pavers */
  /* the floor: dull and scuffed, then clean, polished, skirting boards, a runner at the door, a dark border, a brass line
     in it, a runner along the bar, a medallion, and gold in the border */
  const lf = lvOf('floor');
  const fw = W8 + 0.4, floor = new THREE.Mesh(new THREE.PlaneGeometry(fw, 14.4), new THREE.MeshStandardMaterial({ map: surfTex('floor', st.floor, [fw / 2 / K, 7.2 / K]), color: lf >= 2 ? 0xffffff : 0x9c9288, roughness: lf >= 3 ? 0.24 : lf >= 2 ? 0.38 : 0.72, metalness: 0.05 }));
  floor.scale.set(1 / K, 1 / K, 1); floor.rotation.x = -Math.PI / 2; floor.position.set(W(fw / 2), 0, Zof(7)); floor.receiveShadow = true; padd('floor', floor);
  /* the sidewalk in front of the door, below the cutaway south wall */
  const pw = fw + (map.patio ? 4.8 : 0), slabs = canvasTex(256, 256, (g, w, h) => {
    const r = grain(53); for (let i = 0; i < 4; i++) { const X = i % 2 * 128, Y = (i >> 1) * 128, v = 218 + ((r() * 30) | 0); g.fillStyle = `rgb(${v},${v - 3},${v - 8})`; g.fillRect(X, Y, 128, 128); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(X, Y, 128, 5); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(X, Y + 122, 128, 6); g.fillRect(X + 122, Y, 6, 128); }
    for (let i = 0; i < 90; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.14)' : 'rgba(255,255,255,.2)'; g.fillRect((r() * 60 | 0) * 4, (r() * 60 | 0) * 4, 4 + (r() * 3 | 0) * 4, 4); }
  }, [pw / 2 / K, 1.2 / K]);
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(pw, 2.4), new THREE.MeshStandardMaterial({ map: slabs, color: 0x45433f, roughness: 0.95 }));
  walk.scale.set(1 / K, 1 / K, 1); walk.rotation.x = -Math.PI / 2; walk.position.set(W(pw / 2), -0.01, Zof(-1.2)); group.add(walk);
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

  const B = new Prop(9000), M = new Prop(5000), G = new Prop(1200), T = new Prop(900), all = [B, M, G];
  const cn = map.counter, S = map.stations;
  const [topCol, topMetal] = LOOK.bartop[st.bartop] || LOOK.bartop.walnut;
  const tagAll = (id) => { for (const b of [B, M, G, T]) b.tag(id); };
  /* stand at a spot with the painted, the metal and the glowing batch together. `facing east` is what the bar and the back
     shelf do, so there x runs north along them and z comes out over the floor */
  const stand = (x, y, turn = 0, h = 0) => { for (const b of all) { b.go(x, y, turn, h); b.as(WOOD); } }, leave = () => { for (const b of all) { b.go(); b.as(WOOD); } };
  const EAST = Q, len = (a, b) => (b - a) / K;
  /* EVERY LEVEL IS SEEN (`CONFIG.upgrade`): each of a piece's ten levels adds one thing you can point at, and keeps the rest.
     The bar top: a scuffed narrow board, then the full top, a brass edge, an apron under the lip, panels on the front, an
     arm rail, an inlay, corbels, a glow under the lip, and at the top all of its metal turns to gold. */
  const lb = lvOf('bartop'), btrim = lb >= 10 ? GD : BR, cy = (cn.y0 + cn.y1) / 2, HL = len(cn.y0, cn.y1) / 2, wooden = topMetal <= 0.5 && st.bartop !== 'marble';
  const topBatch = topMetal > 0.5 ? M : T, over = lb >= 2 ? 0.18 : 0.06;
  /* the carcass: matchboard along the front, booted and scuffed in a dive, on a dark kick board */
  B.rbox(cn.x0, cn.x1, cn.y0, cn.y1, 0, 1.03, 0x5a351e, { r: 0 });
  stand(cn.x1, cy, EAST);
  { const n = Math.round(HL * 2 / 1.02), w = HL * 2 / n; for (let i = 0; i < n; i++) B.pic(-HL + i * w, -HL + (i + 1) * w, 0.12, 1.02, 0.006, lb >= 3 ? 'matchclean' : 'match', lb >= 3 ? 0x9a5c36 : 0x92583a); }
  B.bx(-HL, HL, 0, 0.13, 0, 0.035, 0x2a1810, { r: 0.012 }); if (lb < 4) B.bx(-HL, HL, 0.95, 1.02, 0, 0.022, 0x4a2a18, { r: 0.008 });
  /* the foot rail on its brackets, a ball at each end. It is tarnished until the bar top is looked after */
  const frail = lb >= 3 ? BR : 0x8a6c3e;
  M.rod([-HL + 0.02, 0.245, 0.3], [HL - 0.02, 0.245, 0.3], 0.03, frail, 8); for (const k of [-1, 1]) M.ball(k * (HL - 0.01), 0.245, 0.3, 0.042, frail, 8, 4);
  for (let x = -HL + 0.7; x < HL; x += 1.7) { M.tube([[x, 0.2, 0.03], [x, 0.195, 0.2], [x, 0.225, 0.3]], 0.016, frail, 5); M.push(x, 0.2, 0.036, Q).lathe([[0.045, 0], [0.04, 0.012], [0, 0.014]], 8, frail).pop(); }
  /* the end you walk round: its own boards, and a bar towel on a hook */
  stand((cn.x0 + cn.x1) / 2, cn.y0, 0);
  B.pic(-0.5, 0.5, 0.12, 1.02, 0.006, lb >= 3 ? 'matchclean' : 'match', lb >= 3 ? 0x9a5c36 : 0x92583a); B.bx(-0.5, 0.535, 0, 0.13, 0, 0.035, 0x2a1810, { r: 0.012 });
  M.tube([[0.1, 0.93, 0.01], [0.1, 0.9, 0.05], [0.1, 0.93, 0.07]], 0.008, STEEL, 5); B.as(CLOTH).pic(0.01, 0.19, 0.55, 0.92, 0.042, 'towel').as(WOOD);
  leave();
  tagAll('bartop');
  /* the top: boards you can see the joints of, worn rings and all, or one piece of stone or metal */
  { const X0 = cn.x0 - 0.08, X1 = cn.x1 + over, Y0 = cn.y0 - 0.12, Y1 = cn.y1 + 0.12, r = 0.022, c = lb >= 2 ? topCol : dim(topCol, 0.6);
    topBatch.as(st.bartop === 'marble' ? STONE : wooden ? CROSS : PLAIN).rbox(X0, X1, Y0, Y1, 1.02, 1.1, c, { r, off: wooden ? 'top' : '' });
    if (wooden) { const n = Math.round(len(Y0, Y1) / 1.15), z0 = Zof(Y1) + r, z1 = Zof(Y0) - r, d = (z1 - z0) / n; for (let i = 0; i < n; i++) T.mat(W(X0) + r, W(X1) - r, z0 + i * d, z0 + (i + 1) * d, 1.1, lb >= 2 ? 'topclean' : 'barworn', lb >= 2 ? new THREE.Color(topCol).multiplyScalar(1.7).getHex() : dim(topCol, 1.25), i % 2 ? 1 : -1); }
    topBatch.as(WOOD); }
  stand(cn.x1, cy, EAST); const L2 = HL + 0.12, oz = over / K;
  if (lb >= 3) M.bx(-L2 - 0.012, L2 + 0.012, 1.035, 1.085, oz - 0.02, oz + 0.018, btrim, { r: 0.012 });
  if (lb >= 4) { B.bx(-L2, L2, 0.94, 1.02, 0, oz - 0.03, 0x4a2a18, { r: 0.014, under: true }); B.bx(-HL, HL, 0.9, 0.945, 0, 0.055, 0x5e3a22, { r: 0.012, under: true }); }
  if (lb >= 5) for (let x = -HL + 0.52; x + 0.4 < HL; x += 1) B.bx(x - 0.4, x + 0.4, 0.2, 0.86, 0, 0.032, 0x8a5230, { r: 0.01, t: { front: 'panel' } });
  if (lb >= 6) B.bx(-L2, L2, 1.09, 1.135, oz - 0.1, oz + 0.02, 0x2e1a10, { r: 0.02 });
  if (lb >= 7) (lb >= 10 ? M : B).lay(-HL + 0.1, HL - 0.1, -0.17, -0.12, 1.104, lb >= 10 ? GD : 0xc08a48);
  if (lb >= 8) for (let x = -HL + 0.02; x < HL; x += 2) { B.push(x + 0.02, 0, 0, 0, -Q).sawn([[0, 0.14], [0.05, 0.14], [0.06, 0.5], [0.085, 0.66], [0.17, 0.78], [0.19, 0.92], [0, 0.92]], -0.045, 0.045, 0x4a2816, { back: true, side: 0x5e3520 }).pop(); M.bx(x - 0.04, x + 0.08, 0.885, 0.935, 0.0, 0.205, btrim, { r: 0.008, under: true }); M.ball(x + 0.02, 0.62, 0.085, 0.022, btrim, 6, 3); }
  if (lb >= 9) G.bx(-L2, L2, 0.945, 0.972, oz - 0.031, oz - 0.018, 0xffc878, { r: 0, under: true });   // on the face of the apron: tucked up under the lip nobody would ever see it
  leave(); tagAll();
  /* WHAT STANDS ON IT: a mat at the taps, a coaster at every stool, and between the stools a bowl of nuts, napkins in a
     chrome holder, a card in its stand and a jar for tips. Nothing here is stock */
  { const h = 1.1, my = (S.tap0.y + S.tap1.y) / 2; B.go(2.66, my, EAST).mat(-0.5, 0.5, -0.16, 0.16, h + 0.005, 'barmat'); B.go(2.66, S.shot.y, EAST).mat(-0.36, 0.36, -0.1, 0.1, h + 0.005, 'barmat'); }
  /* they are made to be read from the game's own camera, where a hand's width is three dots: a size up, in strong colours, each
     on a dark ring so it stands off the wood */
  map.stools.forEach((y, i) => B.go(cn.x1 + 0.01, y).disc(0, 1.103, 0, 0.108, 0x140a06, null, 10).disc(0, 1.106, 0, 0.092, 0xffffff, i % 2 ? 'coaster2' : 'coaster', 10, 1, 0.4 + i));
  map.stools.slice().sort((a, b) => b - a).forEach((y, i, L) => {
    if (i + 1 >= L.length) return; const q = (y + L[i + 1]) / 2; if (Math.abs(q - S.phone.y) < 0.6) return; stand(2.8, q, 0, 1.1); B.as(PLAIN).disc(0, 0.003, 0, 0.15, 0x140a06, null, 10);
    if (i % 4 === 0) { B.lathe([[0.06, 0], [0.12, 0.06], [0.13, 0.08], [0.115, 0.075], [0.09, 0.05]], 10, 0x2f6f9c); B.lathe([[0.112, 0.065], [0.07, 0.09], [0, 0.1]], 8, 0xc8863c); for (let k = 0; k < 6; k++) B.ball(Math.cos(k * 1.1) * 0.055, 0.092, Math.sin(k * 1.1) * 0.055, 0.021, k % 2 ? 0xf0c070 : 0x9a5a28, 4, 2); }
    else if (i % 4 === 1) { M.bx(-0.075, 0.075, 0, 0.13, -0.095, 0.095, STEEL, { r: 0.014 }); B.bx(-0.05, 0.05, 0.12, 0.165, -0.07, 0.07, 0xf4ecd8, { r: 0.008 }); B.bx(0.07, 0.08, 0.03, 0.1, -0.07, 0.07, 0xc8322a, { r: 0 }); }
    else if (i % 4 === 2) { B.bx(-0.06, 0.06, 0, 0.026, -0.1, 0.1, 0x3a2216, { r: 0.006 }); B.push(0, 0.02, 0, 0, Q * 0.6); B.bx(-0.09, 0.09, 0, 0.22, -0.008, 0.008, 0x1f4a34, { r: 0 }); for (const [a, b, c] of [[0.17, 0.195, 0xffd070], [0.12, 0.135, 0xf6f2e4], [0.085, 0.1, 0xf6f2e4], [0.05, 0.065, 0xf6f2e4]]) B.patch(-0.065, a > 0.15 ? 0.065 : 0.03, a, b, 0.009, c); B.pop(); }
    else { B.lathe([[0.075, 0], [0.09, 0.025], [0.09, 0.14], [0.066, 0.18], [0.074, 0.192], [0.06, 0.19], [0.05, 0.12]], 9, 0x3f8f86); B.pic(-0.055, 0.055, 0.045, 0.125, 0.0905, 'label'); for (const [a, c] of [[0.3, 0x9ad07a], [1.4, 0xb8e08a], [2.4, 0x7ab06a]]) B.push(0, 0.13, 0, 0, a, 0.28).bx(-0.034, 0.034, 0, 0.125, -0.004, 0.004, c, { r: 0 }).pop(); }
  });
  leave();
  /* the back bar, its mirror and its bottles */
  /* the back shelf: two rough boards, then a mirror, brackets, end pillars, a cornice, a brass frame, more pillars, lights
     under the boards, a crown, and gold */
  const ls = lvOf('shelf'), strim = ls >= 10 ? GD : BR, board = ls >= 2 ? 0x6a4226 : 0x4a3626;
  tagAll('shelf');
  const sy = (cn.y0 + 13) / 2, SL = len(cn.y0, 13) / 2;
  B.rbox(0.0, 0.62, cn.y0, 13.0, 0, 0.92, 0x4a2c1c, { r: 0 });
  stand(0, sy, EAST);
  /* the cupboards under it: nailed planks, then doors with a drawer over each */
  { const n = Math.round(SL * 2 / 0.9), w = SL * 2 / n, z = 0.775; for (let i = 0; i < n; i++) { const a = -SL + i * w; if (ls < 2) B.pic(a, a + w, 0.08, 0.9, z + 0.004, 'match', 0x5e3a24); else { B.pic(a + 0.02, a + w - 0.02, 0.1, 0.66, z + 0.004, 'door', 0x6e4429); B.pic(a + 0.02, a + w - 0.02, 0.69, 0.88, z + 0.004, 'drawer', 0x6e4429); } } B.bx(-SL, SL, 0, 0.08, z, z + 0.02, 0x1e120c, { r: 0 }); }
  B.bx(-SL - 0.02, SL + 0.02, 0.905, 0.95, 0, 0.81, ls >= 2 ? 0x3e2416 : 0x33221a, { r: 0.014 });
  for (const h of [1.45, 2.0]) {
    B.bx(-SL, SL, h - 0.05, h, 0, 0.4, board, { r: 0.012, under: true });
    /* a price tag, or a strip of tape with a name on it, here and there along the edge */
    for (let k = 0, x = -SL + 0.55; x < SL - 0.3; k++, x += 1.05 + (k * 37 % 5) * 0.23) { if (ls < 2) B.push(x, h - 0.025, 0.402, 0, 0, (k % 3 - 1) * 0.06).patch(-0.05, 0.05, -0.016, 0.016, 0, 0xa89a78).pop(); else B.pic(x - 0.036, x + 0.036, h - 0.05, h - 0.004, 0.403, 'label', 0xb8a88c); }
    if (ls < 3) for (let x = -SL + 0.3; x < SL; x += 2.1) B.bx(x - 0.03, x + 0.03, h - 0.13, h - 0.045, 0, 0.16, 0x3a281c, { r: 0 });   // a block nailed up under it
  }
  if (ls >= 2) { M.bx(-SL + 0.25, SL - 0.25, 1.0, 2.6, -0.06, 0.024, 0x88939a, { r: 0.014 }); }
  if (ls >= 3) for (let x = -SL + 0.62; x < SL; x += 1.875) for (const h of [1.4, 1.95]) B.push(x, h, 0.024, 0, -Q).sawn([[0, 0], [0.32, 0], [0.32, -0.035], [0.2, -0.06], [0.1, -0.11], [0.05, -0.22], [0, -0.24]], -0.025, 0.025, 0x4a2c1a, { back: true, side: 0x2e1a10 }).pop();
  const pillar = (x) => { B.as(CROSS).bx(x - 0.09, x + 0.09, 0.95, 2.62, 0, 0.44, 0x3f2416, { r: 0.016 }).as(WOOD); for (const k of [-0.045, 0, 0.045]) B.patch(x + k - 0.008, x + k + 0.008, 1.12, 2.4, 0.4415, 0x24130b); B.bx(x - 0.115, x + 0.115, 0.95, 1.07, 0, 0.465, 0x54301c, { r: 0.014 }); B.bx(x - 0.115, x + 0.115, 2.46, 2.53, 0, 0.465, 0x54301c, { r: 0.014 }); if (ls >= 10) M.bx(x - 0.12, x + 0.12, 2.53, 2.62, 0, 0.475, GD, { r: 0.016 }); };
  if (ls >= 4) { pillar(-SL + 0.1); pillar(SL - 0.1); }
  if (ls >= 5) { B.bx(-SL - 0.08, SL + 0.08, 2.62, 2.7, 0, 0.5, 0x3a2014, { r: 0.012, under: true }); B.bx(-SL - 0.12, SL + 0.12, 2.7, 2.77, 0, 0.56, 0x54301c, { r: 0.022, under: true }); for (let x = -SL + 0.1; x < SL; x += 0.36) B.bx(x - 0.05, x + 0.05, 2.575, 2.625, 0.3, 0.49, 0x54301c, { r: 0 }); }
  if (ls >= 6) { for (const h of [1.025, 2.56]) M.rod([-SL + 0.2, h, 0.04], [SL - 0.2, h, 0.04], 0.022, strim, 5); }
  if (ls >= 7) { pillar(-SL / 3); pillar(SL / 3); }
  if (ls >= 8) for (const h of [1.4, 1.95]) G.bx(-SL + 0.12, SL - 0.12, h - 0.022, h - 0.004, 0.33, 0.385, 0xffd9a0, { r: 0 });
  if (ls >= 9) { B.sawn([[-1.4, 2.76], [-1.4, 2.86], [-1.05, 2.9], [-0.7, 3.0], [-0.42, 3.03], [-0.36, 3.1], [0.36, 3.1], [0.42, 3.03], [0.7, 3.0], [1.05, 2.9], [1.4, 2.86], [1.4, 2.76]], 0.02, 0.44, 0x4a2816, { side: 0x6a3f26 }); B.push(0, 2.93, 0.442, Q).disc(0, 0, 0, 0.1, 0x7a1f1f, null, 14).pop(); M.push(0, 2.93, 0.44, Q).lathe([[0.13, 0], [0.125, 0.02], [0.1, 0.012]], 14, strim).pop(); M.push(0, 3.1, 0.25).lathe([[0.06, 0], [0.05, 0.02], [0.025, 0.04], [0.06, 0.085], [0.045, 0.13], [0.012, 0.16], [0, 0.19]], 10, strim).pop(); }
  if (ls >= 10) M.bx(-SL - 0.125, SL + 0.125, 2.755, 2.785, 0.0, 0.565, GD, { r: 0.012 });
  leave(); tagAll();
  /* the bottles on it are your stock (bottles.js, placed by render.js): a new pub's shelves are bare. What does live on the
     counter below them is the bar's own: folded towels, the old radio, a jar of pickled eggs, a knife and a board */
  stand(0.36, 10.55, EAST, 0.95); B.as(CLOTH); [0x2f7a80, 0xf0e8d8, 0xb8483a].forEach((c, i) => { B.bx(-0.13 + i * 0.006, 0.13 - i * 0.004, i * 0.045, i * 0.045 + 0.043, -0.1, 0.1, c, { r: 0.018 }); B.patch(-0.075, -0.05, i * 0.045 + 0.006, i * 0.045 + 0.037, 0.1015, 0xc0392b); });
  stand(0.32, 9.45, EAST, 0.95); B.as(PLAIN).bx(-0.19, 0.19, 0, 0.22, -0.08, 0.08, 0xb8442e, { r: 0.03, top: 0xd05a3c }); B.pic(-0.165, 0.02, 0.035, 0.185, 0.0815, 'grille'); B.push(0.1, 0.125, 0.081, Q).disc(0, 0, 0, 0.055, 0xf4e8c8, null, 12).pop(); B.push(0.1, 0.125, 0.084, 0, 0, 0.5).patch(-0.004, 0.004, 0, 0.05, 0, 0xc0261f).pop(); for (const x of [0.06, 0.14]) M.push(x, 0.045, 0.08, Q).lathe([[0.018, 0], [0.016, 0.02], [0, 0.022]], 8, BR).pop(); M.rod([0.14, 0.2, -0.04], [0.3, 0.52, -0.06], 0.006, STEEL, 4); M.tube([[-0.13, 0.215, 0], [-0.12, 0.265, 0], [0.12, 0.265, 0], [0.13, 0.215, 0]], 0.01, BR, 5);
  stand(0.36, 7.15, EAST, 0.95); B.as(PLAIN).lathe([[0.075, 0], [0.085, 0.02], [0.085, 0.17], [0.06, 0.2], [0.066, 0.205, 0xb03a2a], [0.066, 0.24, 0xb03a2a], [0, 0.245, 0xb03a2a]], 11, 0xc8d4b0); for (const [x, y, z] of [[0.05, 0.05, 0.056], [-0.03, 0.07, 0.07], [0.02, 0.12, 0.072], [-0.055, 0.13, 0.048]]) B.ball(x, y, z, 0.026, 0xfff4e0, 6, 4); B.pic(-0.04, 0.04, 0.075, 0.13, 0.0865, 'label');
  stand(0.38, 6.3, EAST, 0.95); B.bx(-0.15, 0.15, 0, 0.022, -0.1, 0.1, 0xa87444, { r: 0.008, t: { top: 'seatwood' } }); B.as(PLAIN); for (const [x, z] of [[-0.07, -0.02], [-0.02, 0.05]]) B.disc(x, 0.028, z, 0.032, 0xffffff, 'citrus', 8); B.ball(0.05, 0.05, -0.04, 0.034, 0xf0c83a, 7, 5); M.bx(0.01, 0.15, 0.024, 0.03, 0.045, 0.07, STEEL, { r: 0 }); B.bx(0.15, 0.22, 0.02, 0.036, 0.045, 0.07, 0x1a1412, { r: 0.004 });
  leave();
  /* THE ICE: a steel well let into the top, heaped, with its scoop */
  stand(cn.x0 + 0.26, S.ice.y, EAST, 1.02);
  for (const [a, b, c, d] of [[-0.52, 0.52, -0.33, -0.28], [-0.52, 0.52, 0.28, 0.33], [-0.52, -0.47, -0.3, 0.3], [0.47, 0.52, -0.3, 0.3]]) M.bx(a, b, 0, 0.115, c, d, 0xaeb6bb, { r: 0.012 });
  B.as(PLAIN).mat(-0.48, 0.48, -0.29, 0.29, 0.098, 'ice');
  for (const [x, z, t, u] of [[-0.3, -0.1, 0.3, 0.2], [-0.12, 0.08, 1, 0.3], [0.02, -0.14, 0.5, -0.2], [-0.36, 0.13, 1.3, 0.25], [0.12, 0.13, 0.2, 0.3], [-0.16, -0.2, 0.9, 0.1], [-0.22, 0.02, 0.6, 0.35], [0.0, 0.02, 1.2, -0.3]]) B.push(x, 0.085, z, u, t, u).bx(-0.042, 0.042, 0, 0.075, -0.042, 0.042, 0xe4f2fa, { r: 0.01, top: 0xffffff }).pop();
  M.push(0.27, 0.13, -0.02, 0, 0.5, 0.1); M.push(0, 0, 0, 0, 0, Q).lathe([[0.05, 0.1], [0.07, 0.02], [0.065, -0.1]], 9, STEEL, { a0: 0, a1: 0.5, ph: Q }).pop(); M.rod([-0.1, 0.02, 0], [-0.25, 0.05, 0], 0.013, STEEL, 6); M.pop();
  leave();
  /* the taps: dull steel, then chrome, a brass rim on the tray, a taller tower, a rail joining them, brass, a badge on the
     rail, taller again, the badge lit, and gold */
  const lt = lvOf('taps'), tcol = lt >= 10 ? GD : lt >= 6 ? BR : 0xc7ccd1, ttop = 1.1 + 0.4 * tapRise(lt), tmid = (S.tap0.y + S.tap1.y) / 2, tHalf = len(S.tap0.y, S.tap1.y) / 2;
  padd('taps', tapRow(['tap0', 'tap1'].map(id => [cn.x0, S[id].y, new THREE.Color(cfg.drinks[S[id].drink].color)]), chromeMat, lt));
  tagAll('taps');
  stand(cn.x0 + 0.18, tmid, EAST);
  M.bx(-Math.abs(tHalf) - 0.15, Math.abs(tHalf) + 0.15, 1.09, 1.118, -0.15, 0.15, lt >= 2 ? 0x8a9298 : 0x666c70, { r: 0.012 });
  for (let k = 0; k < 2; k++) { const a = Math.abs(tHalf) + 0.13; B.as(PLAIN).mat(k ? 0 : -a, k ? a : 0, -0.13, 0.02, 1.121, 'grate', lt >= 2 ? 0xffffff : 0x8c8c8c); }
  if (lt >= 3) { const a = Math.abs(tHalf) + 0.16; for (const z of [-0.16, 0.16]) M.rod([-a, 1.12, z], [a, 1.12, z], 0.014, lt >= 10 ? GD : BR, 6); for (const x of [-a, a]) M.rod([x, 1.12, -0.16], [x, 1.12, 0.16], 0.014, lt >= 10 ? GD : BR, 6); }
  leave(); stand(cn.x0 + 0.136, tmid, EAST);
  if (lt >= 5) { M.rod([-Math.abs(tHalf), ttop + 0.012, 0], [Math.abs(tHalf), ttop + 0.012, 0], 0.028, tcol, 8); for (const k of [-1, 1]) M.ball(k * Math.abs(tHalf), ttop + 0.012, 0, 0.042, tcol, 8, 5); }
  if (lt >= 7) { M.push(0, ttop + 0.15, 0, Q).lathe([[0.02, -0.022], [0.15, -0.022], [0.155, 0], [0.145, 0.022], [0.12, 0.026]], 16, tcol).pop(); M.rod([0, ttop, 0], [0, ttop + 0.05, 0], 0.02, tcol, 6);
    const f = lt >= 9 ? G : B; for (const t of [0, Math.PI]) { f.push(0, ttop + 0.15, 0, 0, t); f.as(PLAIN); f.push(0, 0, 0.024, Q).disc(0, 0, 0, 0.123, lt >= 9 ? 0xffd070 : 0x7a1f1f, null, 14).pop(); f.patch(-0.03, 0.02, -0.06, 0.035, 0.0262, lt >= 9 ? 0xb8501a : 0xf0b84a); f.patch(-0.034, 0.024, 0.035, 0.055, 0.0262, 0xffffff); f.patch(0.02, 0.045, -0.04, 0.02, 0.0258, lt >= 9 ? 0xb8501a : 0xf0b84a); f.pop(); } }
  leave(); tagAll();
  /* THE SPEED RAIL at the shot well: a dark channel in the top with a steel lip round it, the bottles standing in it */
  const rail = (y, half, col = 0x5a5f64) => { stand(cn.x0 + 0.2, y, EAST, 1.1); const a = half / K; B.lay(-a, a, -0.17, 0.17, 0.003, 0x141416); for (const z of [-0.17, 0.17]) M.bx(-a - 0.02, a + 0.02, 0, 0.05, z - 0.012, z + 0.012, col, { r: 0.005 }); for (const x of [-a - 0.01, a + 0.01]) M.bx(x - 0.012, x + 0.012, 0, 0.05, -0.17, 0.17, col, { r: 0.005 }); leave(); };
  rail(S.shot.y, 0.37, 0xaab2b8);
  /* THE GLASS WASHER under the bar at its station: a steel box with a door, and a rack on top */
  /* the glass washer: a dull box, then bright steel and a rack, a window, a green light, a wider machine, brass, a second
     light and a panel, a taller machine with a lid, a lit window, and gold */
  const lw = lvOf('washer'), wy = S.wash.y, ww = (lw >= 5 ? 0.38 : 0.3) / K, wtrim = lw >= 10 ? GD : lw >= 6 ? BR : 0xc7ccd1, wh = lw >= 8 ? 0.93 : 0.85, wf = 0.27;
  tagAll('washer');
  stand(0.835, wy, EAST);
  B.as(PLAIN).bx(-ww, ww, 0.05, wh, -wf, wf, lw >= 2 ? 0xa4acb2 : 0x6e767c, { r: 0.025, top: lw >= 2 ? 0xb4bcc2 : 0x7c848a, t: { front: 'washer' } });
  for (const x of [-ww + 0.07, ww - 0.07]) B.lathe([[0.035, 0], [0.03, 0.05]], 7, 0x1c1e20) && B.push(x, 0, wf - 0.08).lathe([[0.035, 0], [0.028, 0.06]], 7, 0x1c1e20).pop();
  if (lw < 2) { B.patch(ww * 0.2, ww * 0.62, 0.2, 0.34, wf + 0.003, 0x8a5a3a); B.push(-ww * 0.4, 0.44, wf + 0.004, 0, 0, 0.12).patch(-0.14, 0.14, -0.022, 0.022, 0, 0xd8ccaa).pop(); }   // rust, and a strip of tape
  M.rod([-ww + 0.09, 0.545, wf + 0.05], [ww - 0.09, 0.545, wf + 0.05], 0.016, wtrim, 7); for (const x of [-ww + 0.13, ww - 0.13]) M.rod([x, 0.545, wf], [x, 0.545, wf + 0.05], 0.011, wtrim, 5);
  if (lw >= 3) { const f = lw >= 9 ? G : B; f.pic(-ww + 0.1, ww - 0.1, 0.14, 0.45, wf + 0.006, lw >= 9 ? 'washlit' : 'washglass'); f.pop && M.mould(0, 0.295, [[ww - 0.08, 0.175, wf], [ww - 0.085, 0.17, wf + 0.014], [ww - 0.1, 0.155, wf + 0.008]], wtrim); }
  const lampOn = (x, c) => { M.push(x, 0.675, wf, Q).lathe([[0.03, 0], [0.028, 0.01], [0.02, 0.011]], 9, STEEL).pop(); G.push(x, 0.675, wf + 0.006, Q).lathe([[0.02, 0], [0.012, 0.014], [0, 0.017]], 8, c).pop(); };
  if (lw >= 4) lampOn(-ww + 0.09, 0x4dff7a);
  if (lw >= 7) { lampOn(-ww + 0.18, 0xffc83d); B.bx(0, ww - 0.07, 0.62, 0.73, wf - 0.01, wf + 0.008, 0x15171a, { r: 0.005 }); for (let k = 0; k < 4; k++) B.patch(0.04 + k * 0.08, 0.09 + k * 0.08, 0.65, 0.7, wf + 0.0095, [0x9fe8ff, 0xe8f4f8, 0xe8f4f8, 0xff8a6a][k]); }
  if (lw >= 8) M.bx(-ww + 0.03, ww - 0.03, wh, wh + 0.03, -wf + 0.03, wf - 0.03, wtrim, { r: 0.012 });
  /* the drainer beside it on the bar, and its rack of pegs */
  leave(); stand(cn.x0 + 0.31, wy, EAST, 1.1);
  M.bx(-0.37, 0.37, 0, 0.012, -0.34, 0.34, 0xa9b0b5, { r: 0.005 }); for (let k = -3; k <= 3; k++) B.lay(-0.33, 0.33, k * 0.09 - 0.008, k * 0.09 + 0.008, 0.0135, 0x5a6268);
  if (lw >= 2) { for (const z of [-0.28, 0.28]) M.rod([-0.33, 0.05, z], [0.33, 0.05, z], 0.009, 0xdfe5ea, 5); for (let k = -2; k <= 2; k++) M.tube([[k * 0.14, 0.012, -0.3], [k * 0.14, 0.055, -0.28], [k * 0.14, 0.055, 0.28], [k * 0.14, 0.012, 0.3]], 0.008, 0xdfe5ea, 5); }
  leave(); tagAll();
  /* THE SINK: a rolled steel edge round the basin, a swan neck tap with its two handles, a sponge and a brush */
  stand(cn.x0 + 0.29, S.sink.y, EAST, 1.1);
  M.bx(-0.5, 0.5, 0, 0.022, -0.33, 0.33, 0xb8c0c5, { r: 0.01 }); B.as(PLAIN).mat(-0.45, 0.45, -0.29, 0.29, 0.0245, 'basin');
  M.push(0.3, 0.02, 0.24); M.lathe([[0.04, 0], [0.036, 0.02], [0.02, 0.03]], 10, STEEL); M.tube([[0, 0.02, 0], [0, 0.27, 0], [0, 0.34, -0.03], [0, 0.365, -0.09], [0, 0.34, -0.15], [0, 0.27, -0.17]], 0.018, STEEL, 8); for (const s of [-1, 1]) { M.push(s * 0.085, 0, 0).lathe([[0.022, 0], [0.014, 0.03], [0.014, 0.05], [0, 0.055]], 8, STEEL).rod([-0.04, 0.05, 0], [0.04, 0.05, 0], 0.009, STEEL, 5).ball(0.045, 0.05, 0, 0.012, s < 0 ? 0xc0392b : 0x3a7ad8, 6, 3).pop(); } M.pop();
  B.bx(-0.43, -0.33, 0.024, 0.06, 0.23, 0.3, 0xf0c83a, { r: 0.01, top: 0x3f8a4a }); B.bx(-0.28, -0.12, 0.024, 0.05, 0.24, 0.29, 0xa87444, { r: 0.008 }); B.bx(-0.27, -0.18, 0.05, 0.075, 0.245, 0.285, 0xf4ecd8, { r: 0 });
  leave();
  /* THE TILL: an old brass faced register, its keys to you and its sale flag up to the room, the drawer under it */
  stand(cn.x0 + 0.34, S.phone.y, -Q, 1.1); B.as(PLAIN);
  B.bx(-0.33, 0.33, 0, 0.1, -0.25, 0.25, 0x4a2a18, { r: 0.014 }); B.pic(-0.28, 0.28, 0.015, 0.09, 0.2515, 'drawer', 0xc89058);
  B.push(0, 0, 0, 0, -Q).sawn([[-0.22, 0.1], [-0.2, 0.15], [-0.04, 0.24], [0.02, 0.26], [0.05, 0.34], [0.1, 0.4], [0.2, 0.4], [0.24, 0.33], [0.24, 0.1]].map(([a, b]) => [-a, b]), -0.29, 0.29, 0x2f2a2a, { back: true, side: 0x453c3a }).pop();
  B.push(0, 0.197, 0.12, -Q + 0.5).pic(-0.24, 0.24, -0.085, 0.085, 0.006, 'till').pop();
  M.bx(-0.305, 0.305, 0.095, 0.115, -0.255, 0.23, BR, { r: 0.006 }); for (const x of [-0.292, 0.292]) M.rod([x, 0.12, -0.23], [x, 0.39, -0.21], 0.016, BR, 6);
  M.bx(-0.25, 0.25, 0.395, 0.42, -0.22, -0.08, BR, { r: 0.01 }); M.bx(-0.17, 0.17, 0.42, 0.54, -0.185, -0.115, BR, { r: 0.02 }); for (const x of [-0.17, 0.17]) M.ball(x, 0.55, -0.15, 0.024, BR, 7, 4);
  for (const [t, z] of [[0, -0.114], [Math.PI, 0.186]]) B.push(0, 0, 0, 0, t).pic(-0.145, 0.145, 0.44, 0.525, z, 'tillsign').pop();
  B.push(0, 0, 0, 0, Math.PI); B.pic(-0.24, 0.24, 0.13, 0.36, 0.2405, 'panel', 0xd8a050); B.pop();
  M.rod([0.31, 0.2, 0.0], [0.36, 0.2, 0.0], 0.012, STEEL, 5); M.rod([0.36, 0.2, 0], [0.36, 0.3, 0.08], 0.011, STEEL, 5); B.ball(0.36, 0.31, 0.088, 0.024, 0x1a1412, 6, 4);
  leave();
  /* THE PHONE on the shelf behind: a dial, a cradle, the handset and its curly cord */
  stand(0.2, S.phone.y, EAST, 1.45); B.as(PLAIN); B.push(0, 0, 0, 0, -Q).sawn([[-0.11, 0], [-0.11, 0.05], [0.0, 0.13], [0.09, 0.13], [0.09, 0]].map(([a, b]) => [-a, b]), -0.12, 0.12, 0x1c1c20, { back: true, side: 0x2c2c32 }).pop();
  B.push(0, 0.092, 0.058, Q - 0.62).disc(0, 0.004, 0, 0.062, 0xffffff, 'phone', 12).pop(); for (const x of [-0.07, 0.07]) B.bx(x - 0.012, x + 0.012, 0.13, 0.16, -0.06, 0.0, 0x26262a, { r: 0.004 });
  B.tube([[-0.16, 0.15, -0.03], [-0.13, 0.185, -0.03], [0, 0.195, -0.03], [0.13, 0.185, -0.03], [0.16, 0.15, -0.03]], [0.034, 0.022, 0.018, 0.022, 0.034], 0x1c1c20, 6); { const c = []; for (let k = 0; k < 14; k++) c.push([-0.17 - (k % 2) * 0.022, 0.13 - k * 0.0085, 0.02 + (k % 2) * 0.012]); B.tube(c, 0.006, 0x101012, 3); }
  leave();
  /* the stools: a wooden post and a thin seat, then chrome, a foot plate, a padded seat, brass on the plate, a back rest,
     a trim ring, a brass post, a taller back, and gold with a button on the seat */
  const lst = lvOf('stools'), smet = lst >= 10 ? GD : lst >= 8 ? BR : 0xc7ccd1, sring = lst >= 10 ? GD : lst >= 5 ? BR : 0xc7ccd1, backTop = lst >= 9 ? 1.18 : 1.02;
  const vinyl = lst >= 2 ? LOOK.stools[st.stools] || LOOK.stools.red : dim(LOOK.stools[st.stools] || LOOK.stools.red, 0.7), spotted = st.stools === 'leopard', seatR = lst >= 4 ? 0.265 : 0.225, seatTop = lst >= 4 ? 0.86 : 0.805, pipe = lst >= 4 ? new THREE.Color(vinyl).lerp(new THREE.Color(0xfff0d8), 0.55).getHex() : dim(vinyl, 0.6), key = 'stool' + lst + st.stools;
  tagAll('stools');
  for (const y of map.stools) {
    for (const b of [B, M, T]) b.go(map.stoolX, y);
    if (lst < 2) B.stamp(key + 'b', (p) => { p.foot = true; p.as(CROSS).lathe([[0.205, 0], [0.18, 0.04], [0.06, 0.08], [0.05, 0.18], [0.076, 0.24], [0.044, 0.32], [0.046, 0.52], [0.066, 0.6], [0.06, 0.67], [0.16, 0.72]], 9, 0x5a3a22); p.hoop(0, 0.26, 0, 0.13, 0.014, 0x4a2e1a, 10, 3); for (const a of [0, Q, 2 * Q, 3 * Q]) p.rod([Math.cos(a) * 0.05, 0.26, Math.sin(a) * 0.05], [Math.cos(a) * 0.13, 0.26, Math.sin(a) * 0.13], 0.011, 0x4a2e1a, 4); });
    else M.stamp(key + 'm', (p) => {
      p.lathe([[0.228, 0], [0.2, 0.034], [0.05, 0.1], [0.04, 0.4], [0.054, 0.41], [0.035, 0.45], [0.036, 0.7]], 10, smet);
      if (lst >= 3) { p.hoop(0, 0.3, 0, 0.185, 0.017, sring, 12, 3); for (const a of [0.5, 0.5 + TAU / 3, 0.5 + 2 * TAU / 3]) p.rod([Math.cos(a) * 0.04, 0.3, Math.sin(a) * 0.04], [Math.cos(a) * 0.18, 0.3, Math.sin(a) * 0.18], 0.012, sring, 4); }
      if (lst >= 7) p.lathe([[0.262, 0.708], [0.288, 0.72], [0.278, 0.75]], 14, sring);
      if (lst >= 6) for (const d of [-0.15, 0.15]) p.tube([[0.2, 0.72, d], [0.29, 0.74, d], [0.325, 0.8, d * 1.04], [0.33, 0.9, d * 1.04]], 0.014, smet, 5);
      if (lst >= 10) p.push(0, seatTop, 0).lathe([[0.034, 0], [0.026, 0.012], [0, 0.018]], 9, GD).pop();
    });
    if (lst >= 2) B.stamp(key + 'p', (p) => { p.as(PLAIN); if (lst < 7) p.hoop(0, lst >= 4 ? 0.772 : 0.748, 0, seatR + 0.002, 0.011, pipe, 12, 3); if (lst >= 4) p.hoop(0, seatTop - 0.018, 0, seatR - 0.018, 0.009, pipe, 12, 3); });
    (lst >= 2 ? T : B).stamp(key + 's', (p) => {   // the cushion: buttoned and stitched, with a shine where it is sat on, or a patch in a dive
      p.as(PLAIN); const h = seatTop - 0.72; p.lathe([[seatR - 0.03, 0.716], [seatR, 0.72 + h * 0.3], [seatR, 0.72 + h * 0.62], [seatR - 0.018, 0.72 + h * 0.88], [seatR - 0.05, seatTop]], 12, vinyl); p.disc(0, seatTop, 0, seatR - 0.05, spotted ? 0xffffff : new THREE.Color(vinyl).multiplyScalar(1.12).getHex(), spotted ? 'leopard' : lst < 2 ? 'seatworn' : 'seat', 12);
      if (lst >= 6) for (let k = -2; k < 2; k++) { const a = k * 0.36, b = a + 0.36, R0 = 0.315, R1 = 0.375, y0 = 0.86, P = (t, r, h2) => [Math.cos(t) * r, h2, Math.sin(t) * r], r = 0.018; /* a back rest that curves round you, buttoned down its middle */ const Q4 = (e, f, g, h, c) => p.quad(h, g, f, e, c);
        Q4(P(a, R0, y0 + r), P(a, R0, backTop - r), P(b, R0, backTop - r), P(b, R0, y0 + r), vinyl); Q4(P(b, R1, y0 + r), P(b, R1, backTop - r), P(a, R1, backTop - r), P(a, R1, y0 + r), dim(vinyl, 0.85)); Q4(P(a, R0, backTop - r), P(a, R0 + r, backTop), P(b, R0 + r, backTop), P(b, R0, backTop - r), vinyl); Q4(P(a, R0 + r, backTop), P(a, R1 - r, backTop), P(b, R1 - r, backTop), P(b, R0 + r, backTop), vinyl); Q4(P(a, R1 - r, backTop), P(a, R1, backTop - r), P(b, R1, backTop - r), P(b, R1 - r, backTop), vinyl);
        if (k === -2) Q4(P(a, R0, y0 + r), P(a, R1, y0 + r), P(a, R1, backTop - r), P(a, R0, backTop - r), vinyl); if (k === 1) Q4(P(b, R1, y0 + r), P(b, R0, y0 + r), P(b, R0, backTop - r), P(b, R1, backTop - r), vinyl); }
    });
    if (lst >= 6) B.stamp(key + 'r', (p) => { const a = []; for (let k = -2; k <= 2; k++) a.push([Math.cos(k * 0.36) * 0.376, backTop - 0.016, Math.sin(k * 0.36) * 0.376]); p.as(PLAIN).tube(a, 0.009, pipe, 3); p.tube(a.map(([x, , z]) => [x, 0.878, z]), 0.009, pipe, 3); });
  }
  leave(); T.go(); tagAll();
  /* the door and its sign: a bare frame and a plain board, then a gold border on the sign, a green frame and a red mat with
     a brass sill, a lamp on the sign, a header board, lanterns, a finer sign, planters, a wide frame with kick plates, and gold */
  const ld = lvOf('door'), dtrim = ld >= 10 ? GD : BR, dcol = ld >= 3 ? 0x1f4230 : 0x4a2e1c, dlit = ld >= 3 ? 0x2f5c44 : 0x5e3c26, dw = ld >= 9 ? 0.24 : 0.15, dx = map.doorIn[0];
  tagAll('door'); stand(dx, -0.05); B.foot = true;
  for (const k of [-1, 1]) {   // each post is a boxed pilaster: a plinth, a sunk panel, a cap
    const x = k * (0.6 + dw / 2), h = dw / 2; B.as(CROSS).bx(x - h, x + h, 0, 2.3, -0.1, 0.1, dcol, { r: 0.016 }).as(WOOD);
    B.bx(x - h - 0.02, x + h + 0.02, 0, 0.2, -0.12, 0.12, dlit, { r: 0.016 }); B.bx(x - h - 0.02, x + h + 0.02, 2.14, 2.2, -0.12, 0.12, dlit, { r: 0.014, under: true });
    if (ld >= 3) for (const t of [0, Math.PI]) { B.push(x, 0, 0, 0, t); B.pic(-h + 0.018, h - 0.018, 1.18, 2.08, 0.1025, 'panel', dlit); B.pic(-h + 0.018, h - 0.018, 0.28, 1.1, 0.1025, 'panel', dlit); B.pop(); }
    else { B.push(x, 1.3, 0.1015, 0, 0, 0.1).patch(-0.04, 0.04, -0.06, 0.06, 0, 0xe8dcb0).pop(); B.patch(x - 0.03, x + 0.045, 0.5, 0.62, 0.1012, 0x8a6a4a); }   // a torn flyer and chipped varnish
    for (const y of [0.42, 1.15, 1.9]) M.bx(k * 0.6 - 0.012, k * 0.6 + 0.012, y - 0.05, y + 0.05, -0.05, 0.02, ld >= 3 ? dtrim : 0x6a6e72, { r: 0.004 });
  }
  B.bx(-0.6 - dw, 0.6 + dw, 2.3, 2.45, -0.1, 0.1, dcol, { r: 0.018, under: true }); B.bx(-0.64 - dw, 0.64 + dw, 2.43, 2.475, -0.13, 0.13, dlit, { r: 0.014, under: true });
  if (ld >= 5) { B.bx(-0.7 - dw, 0.7 + dw, 2.47, 2.6, -0.14, 0.14, 0x16301f, { r: 0.02, under: true }); B.bx(-0.75 - dw, 0.75 + dw, 2.59, 2.64, -0.18, 0.18, 0x1f4230, { r: 0.018, under: true }); for (const z of [-0.145, 0.145]) M.rod([-0.7 - dw, 2.51, z], [0.7 + dw, 2.51, z], 0.014, dtrim, 5); }
  if (ld >= 6) for (const k of [-1, 1]) {   // coach lanterns on scrolled arms
    const lx = k * (0.77 + dw), I = 0x17181a; B.as(PLAIN).push(lx, 1.72, -0.02); G.push(lx, 1.72, -0.02);
    B.lathe([[0.02, -0.07], [0.045, -0.03], [0.1, 0], [0.1, 0.022]], 4, I, { ph: Q / 2, flat: true }); G.lathe([[0.082, 0.022], [0.108, 0.24]], 4, 0xffc070, { ph: Q / 2, flat: true }); G.push(0, 0.06, 0).lathe([[0.02, 0], [0.012, 0.09], [0, 0.12]], 5, 0xfff6d0).pop();
    for (const a of [0, 1, 2, 3]) { const c = Math.cos(Q / 2 + a * Q), s = Math.sin(Q / 2 + a * Q); B.rod([c * 0.084, 0.02, s * 0.084], [c * 0.112, 0.245, s * 0.112], 0.008, I, 4); }
    B.lathe([[0.135, 0.24], [0.135, 0.262], [0.05, 0.34], [0.03, 0.37]], 4, I, { ph: Q / 2, flat: true }); B.ball(0, 0.39, 0, 0.024, dtrim, 6, 4); B.tube([[0, 0.4, 0], [0, 0.47, 0], [-k * 0.07, 0.5, 0], [-k * 0.15, 0.44, 0]], 0.012, I, 5); B.pop(); G.pop();
  }
  if (ld >= 8) for (const k of [-1, 1]) {   // clipped box in banded tubs, with a few flowers round the foot
    B.push(k * 1.45, 0, -0.26); M.push(k * 1.45, 0, -0.26); B.as(CROSS).lathe([[0.18, 0], [0.24, 0.42], [0.21, 0.42], [0.2, 0.38]], 12, 0x7a5030); for (const [y, r] of [[0.09, 0.198], [0.32, 0.23]]) M.lathe([[r, y], [r + 0.004, y + 0.035]], 12, ld >= 10 ? GD : 0x8a9096); B.disc(0, 0.385, 0, 0.2, 0x24160e, null, 10);
    B.as(STONE); B.lathe([[0.05, 0.4], [0.2, 0.46], [0.235, 0.58, 0x2a6236], [0.215, 0.72, 0x2f6b3a], [0.165, 0.88, 0x35783f], [0.105, 1.02, 0x3f8a4a], [0.045, 1.13, 0x4c9a52], [0, 1.18, 0x58a85c]], 10, 0x24552f, { flat: true }); for (let i = 0; i < 16; i++) { const h = 0.5 + i * 0.04, r = 0.232 * Math.sqrt(1 - (h - 0.4) / 0.8), a = i * 2.4; B.leaf([Math.cos(a) * r * 0.8, h, Math.sin(a) * r * 0.8], [Math.cos(a) * (r + 0.05), h + 0.045, Math.sin(a) * (r + 0.05)], 0.032, i % 2 ? 0x5cae60 : 0x46934c); } B.as(PLAIN); for (let i = 0; i < 9; i++) { const a = i * 0.7; B.ball(Math.cos(a) * 0.19, 0.42 + (i % 3) * 0.018, Math.sin(a) * 0.19, 0.028, [0xe8546a, 0xfff0e0, 0xffc83d][i % 3], 5, 3); } B.as(WOOD); B.pop(); M.pop();
  }
  if (ld >= 9) for (const k of [-1, 1]) M.bx(k * (0.6 + dw / 2) - dw / 2 - 0.014, k * (0.6 + dw / 2) + dw / 2 + 0.014, 0.02, 0.34, -0.112, 0.112, dtrim, { r: 0.012 });
  B.foot = false; leave();
  stand(dx, 0.55); B.as(CLOTH);
  if (ld >= 3) { B.bx(-0.72, 0.72, 0, 0.016, -0.5, 0.45, 0x5a1f1f, { r: 0.006 }); B.mat(-0.7, 0.7, -0.43, 0.43, 0.018, 'welcome'); for (const t of [0, Math.PI]) B.push(0, 0, 0, 0, t).mat(-0.7, 0.7, 0.45, 0.5, 0.012, 'fringe').pop(); M.bx(-0.75, 0.75, 0, 0.022, 0.55, 0.66, dtrim, { r: 0.008 }); }
  else { B.bx(-0.62, 0.62, 0, 0.018, -0.42, 0.42, 0x3a2c1c, { r: 0.006 }); B.mat(-0.6, 0.6, -0.4, 0.4, 0.02, 'doormat'); B.as(WOOD).bx(-0.62, 0.62, 0, 0.022, 0.58, 0.72, 0x5a4634, { r: 0.008 }); }
  leave(); tagAll();
  /* THE SIDEWALK BOARD: two slates in timber leaning on each other, hinged at the top, a chain between them */
  { const sg = S.sign; stand(sg.x, sg.y - 0.15); B.foot = true;
    for (const t of [0, Math.PI]) { B.push(0, 0, 0, 0, t).push(0, 0.92, 0.02, -0.24); B.as(CROSS); for (const x of [-0.29, 0.29]) B.bx(x - 0.028, x + 0.028, -0.95, 0.02, -0.02, 0.02, 0x7a4a2a, { r: 0.008 }); B.as(WOOD); for (const y of [-0.04, -0.82]) B.bx(-0.27, 0.27, y - 0.03, y + 0.03, -0.016, 0.016, 0x7a4a2a, { r: 0 }); B.as(PLAIN).bx(-0.262, 0.262, -0.8, -0.06, -0.01, 0.006, 0x22302a, { r: 0, tc: 0xffffff, t: { front: 'sidewalk' } }); B.pop().pop(); }
    for (const x of [-0.18, 0.18]) M.push(x, 0.93, 0).bx(-0.035, 0.035, -0.012, 0.014, -0.035, 0.035, BR, { r: 0.006 }).pop();
    M.tube([[0.3, 0.35, 0.15], [0.3, 0.3, 0], [0.3, 0.35, -0.15]], 0.006, STEEL, 4); B.foot = false; leave(); }
  /* the patio: pavers, a fence, string lights overhead */
  if (map.patio) {
    const pb = map.patioBox;
    const pav = canvasTex(128, 128, (g, w, h) => { const r = grain(3); g.fillStyle = '#4a3a30'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 16; x < w; x += 32) { g.fillStyle = 'hsl(12,' + (25 + r() * 15) + '%,' + (28 + r() * 10) + '%)'; g.fillRect(x + 1, y + 1, 30, 14); } }, [3, 6]);
    const pf = new THREE.Mesh(new THREE.PlaneGeometry(pb.x1 - pb.x0 + 0.8, pb.y1 - pb.y0 + 0.6), new THREE.MeshStandardMaterial({ map: pav, roughness: 0.9 }));
    pf.scale.set(1 / K, 1 / K, 1); pf.rotation.x = -Math.PI / 2; pf.position.set(W((pb.x0 + pb.x1) / 2 + 0.1), 0.005, Zof((pb.y0 + pb.y1) / 2)); pf.receiveShadow = true; group.add(pf);
    /* THE FENCE: pointed pickets on two rails, a capped post every fourth, a flower box on the long side */
    const fence = (x, y, turn, L) => {
      stand(x, y, turn); B.foot = true; const n = Math.round(L / 0.31);
      for (const h of [0.38, 0.92]) B.bx(-L / 2, L / 2, h - 0.04, h + 0.04, -0.05, -0.015, 0x6b4a2a, { r: 0 });
      B.as(CROSS); for (let i = 0; i <= n; i++) { const u = -L / 2 + i * L / n;
        if (i % 5 === 0) { B.bx(u - 0.055, u + 0.055, 0, 1.2, -0.07, 0.05, 0x7a5432, { r: 0.01, off: 'top' }); B.lathe([[0.1, 1.19], [0.1, 1.215], [0, 1.31]], 4, 0x8c6340, { ph: Q / 2, flat: true }); }
        else B.sawn([[u - 0.055, 0.05], [u + 0.055, 0.05], [u + 0.055, 1.0], [u, 1.08], [u - 0.055, 1.0]], -0.015, 0.012, i % 2 ? 0x7a5432 : 0x846038, { back: true }); }
      B.foot = false; leave(); };
    const mid = (pb.y0 - 0.3 + pb.y1 + 0.35) / 2, fx = (W8 + 0.42 + pb.x1 + 0.4) / 2, fl = len(W8 + 0.42, pb.x1 + 0.4);
    fence(pb.x1 + 0.4, mid, EAST, len(pb.y0 - 0.3, pb.y1 + 0.35)); fence(fx, pb.y0 - 0.3, 0, fl); fence(fx, pb.y1 + 0.35, 0, fl);
    stand(pb.x1 + 0.3, mid, EAST); for (const x of [-3.2, 0, 3.2]) { B.as(WOOD).bx(x - 0.55, x + 0.55, 0.82, 1.0, -0.16, 0.02, 0x9a5a34, { r: 0.012 }); B.lay(x - 0.52, x + 0.52, -0.14, 0, 1.002, 0x24160e); B.as(PLAIN); for (let i = 0; i < 9; i++) B.ball(x - 0.46 + i * 0.115, 1.03 + (i % 3) * 0.025, -0.08 + (i % 2) * 0.05, 0.055, i % 3 ? [0xe8546a, 0xffc83d, 0xf4ecf0][i % 3] : 0x3f8a4a, 5, 3); } leave();
    /* the strings run wall to fence on a pole each, sagging between */
    for (let i = 0; i < 4; i++) { const y = pb.y0 + 0.6 + i * 2.6, p = []; for (let k = 0; k <= 10; k++) p.push([W(W8 + 0.4 + k * (pb.x1 - W8) / 10), 2.72 - Math.sin(k / 10 * Math.PI) * 0.35, Zof(y)]); bulbString(B, G, p, 0.045, [0xffd58a, 0xff9a6a, 0xfff2c0]);
      B.go(pb.x1 + 0.4, y).as(PLAIN).rod([0, 0, 0], [0, 2.76, 0], 0.028, 0x2a2c2e, 6).ball(0, 2.78, 0, 0.04, BR, 6, 4).go(); }
    out.patioLight = new THREE.PointLight(0xffc27a, 6, 9, 1.4); out.patioLight.position.set(W((pb.x0 + pb.x1) / 2), 2.4, Zof(8.5)); group.add(out.patioLight);
  }
  /* the lamps: a bare bulb on a cord, then a small shade, a full one, a brass cap and chain, a wider shade, a second tier,
     a globe, a brass rim, a brighter light, and gold hung with crystal */
  const ll = lvOf('lamps'), ltrim = ll >= 10 ? GD : BR, lampWide = ll >= 5 ? 1.25 : ll >= 3 ? 1 : 0.7, lcol = LOOK.lamps[st.lamps] || LOOK.lamps.green;
  const lampAt = (map.barExt ? [3.2, 6.4, 9.4, 12.0] : [4.6, 8.0, 11.4]).map(y => [2.5, y]);
  for (let x = 10; x < W8; x += 4) for (const y of [4.5, 10]) lampAt.push([x, y]);
  tagAll('lamps');
  for (const [x, y] of lampAt) {
    for (const b of all) b.go(x, y); B.as(PLAIN);
    /* a rose in the ceiling, then a cord with a twist in it, or a chain */
    B.lathe([[0.03, 3.34], [0.07, 3.36], [0.08, 3.4]], 9, ll >= 4 ? 0x8a6a34 : 0x2a2624);
    if (ll >= 4) M.stamp('lampchain' + ltrim, (p) => { p.lathe([[0.085, 2.87], [0.08, 2.91], [0.02, 2.99]], 10, ltrim); for (let k = 0; k < 4; k++) p.push(0, 3.03 + k * 0.092, 0, Q, 0, k % 2 ? Q : 0).hoop(0, 0, 0, 0.02, 0.006, ltrim, 4, 3, 2.7).pop(); });
    else { B.tube([[0, ll >= 2 ? 2.88 : 2.7, 0], [0.006, 3.0, 0.004], [-0.005, 3.2, 0], [0, 3.36, 0]], 0.009, 0x1a1a1a, 4); if (ll < 2) { B.lathe([[0.036, 2.655], [0.04, 2.7], [0.03, 2.73], [0.012, 2.75]], 8, 0x1c1a18); B.bx(0.03, 0.055, 2.69, 2.71, -0.006, 0.006, 0xd8d0c0, { r: 0 }); } }
    if (ll >= 6) B.lathe([[0.2, 2.885], [0.13, 2.97], [0.06, 3.0]], 12, lcol);
    if (ll >= 7) G.lathe([[0.195, 2.868], [0.208, 2.876], [0.203, 2.896]], 12, 0xffd890);   // the light spills out round the second tier: the globe itself is under the shade, where only a guest can see it
    if (ll >= 8) M.hoop(0, 2.598, 0, 0.325 * lampWide + 0.008, 0.013, ltrim, 16, 3);
    if (ll >= 9) M.lathe([[0.115, 2.94], [0.12, 2.955], [0.055, 3.01], [0.05, 3.04], [0.028, 3.07], [0, 3.08]], 10, ltrim);   // a brass crown on the top tier, to go with the brighter bulb
    if (ll >= 10) for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, r = 0.32 * lampWide + 0.01; G.push(Math.cos(a) * r, 2.585, Math.sin(a) * r, 0, 0, 0).lathe([[0, -0.12], [0.022, -0.07], [0, 0]], 4, k % 2 ? 0xfff2c8 : 0xffffff, { flat: true }).pop(); }
  }
  leave(); tagAll('floor');
  {
    const fx0 = cn.x1 + 1.15, fx1 = W8 - 0.25, fy0 = 1.3, fy1 = 13.5, ftrim = lf >= 10 ? GD : BR;
    const ring = (b, d, wd, h, col) => { b.box(fx0 + d, fx1 - d, fy0 + d, fy0 + d + wd, 0, h, col); b.box(fx0 + d, fx1 - d, fy1 - d - wd, fy1 - d, 0, h, col); b.box(fx0 + d, fx0 + d + wd, fy0 + d, fy1 - d, 0, h, col); b.box(fx1 - d - wd, fx1 - d, fy0 + d, fy1 - d, 0, h, col); };
    if (lf >= 4) { const skirt = (a) => { B.rbox(...a, 0, 0.11, 0x3a2114, { r: 0.01 }); }; skirt([0.7, W8 + 0.2, 14.1, 14.2]); B.rbox(0.7, W8 + 0.2, 14.14, 14.2, 0.1, 0.17, 0x4a2c1a, { r: 0.014 }); if (!map.patio) { skirt([W8 + 0.1, W8 + 0.2, 0, 14.1]); } }
    /* a woven runner in from the door and another along the stools, bordered, their ends fringed */
    const runner = (x, y, turn, w, L, h, col) => { stand(x, y, turn); B.as(CLOTH); const n = Math.round(L / (w * 1.25)), d = L / n; for (let i = 0; i < n; i++) B.mat(-L / 2 + i * d, -L / 2 + (i + 1) * d, -w / 2, w / 2, h, 'runner', col); for (const s of [-1, 1]) B.push(s * (L / 2 + 0.035), 0, 0, 0, s * Q).mat(-w / 2, w / 2, -0.035, 0.035, h - 0.002, 'fringe').pop(); leave(); };
    if (lf >= 5) runner(map.doorIn[0], 2.25, Q, 1.1 / K, 2.3 / K, 0.012, 0x8a2a30);
    if (lf >= 6) ring(B, 0, 0.12, 0.006, 0x2a1810);
    if (lf >= 7) ring(M, 0.16, 0.03, 0.007, ftrim);
    if (lf >= 8) runner(cn.x1 + 0.63, cy, EAST, 0.7 / K, len(cn.y0 + 0.15, cn.y1 - 0.15), 0.009, 0x6a2026);
    if (lf >= 9) {   // the medallion: a compass laid in the boards
      stand((fx0 + fx1) / 2, 7.4); const R = 0.95 / K * 0.8; B.disc(0, 0.008, 0, R * 1.25, 0x2a1810, null, 28); M.ring(0, 0.0105, 0, R * 1.08, R * 1.16, ftrim, 28); B.disc(0, 0.0105, 0, R * 1.02, 0x5a1f1f, null, 28);
      for (let k = 0; k < 8; k++) { const a = k * Q / 2, l = k % 2 ? R * 0.62 : R * 0.98, w = R * 0.17, c = Math.cos(a), s = Math.sin(a), p = (u, v) => [c * u - s * v, 0.013 + (k % 2 ? 0 : 0.0015), s * u + c * v]; B.tri(p(0, 0), p(w, w), p(l, 0), k % 2 ? 0x8a5a2a : 0xf0d8a0); B.tri(p(0, 0), p(l, 0), p(w, -w), k % 2 ? 0x4a2c16 : 0x9a6a34); }
      M.lathe([[0.1, 0.014], [0.08, 0.022], [0, 0.024]], 12, ftrim); leave(); }
    if (lf >= 10) ring(M, 0.03, 0.05, 0.009, GD);
  }
  tagAll();
  /* the frames round the panes in the east wall. Flat, and facing in only: that wall is cut away while you play, and anything
     with a back to it would hang in the air */
  for (const y of map.patio ? [3.2, 12] : [5.5, 9.5]) { stand(W8 + 0.12, y, -Q); const c = 0x5e3a22, d = 0x3a2014; for (const [x0, x1, y0, y1, k] of [[-1.09, 1.09, 2.5, 2.62, c], [-1.09, 1.09, 1.18, 1.3, c], [-1.09, -0.97, 1.3, 2.5, c], [0.97, 1.09, 1.3, 2.5, c], [-0.025, 0.025, 1.3, 2.5, d], [-0.97, 0.97, 1.93, 1.98, d], [-1.16, 1.16, 1.12, 1.18, 0x7a4e30]]) B.patch(x0, x1, y0, y1, 0, k); leave(); }
  /* what the neon hangs from: a black channel behind it, its transformer and the lead */
  stand(2.6, 14.15); B.as(PLAIN); for (const h of [2.56, 2.94]) B.bx(-1.7, 1.7, h - 0.012, h + 0.012, 0, 0.018, 0x17130f, { r: 0 }); B.bx(1.62, 1.8, 2.38, 2.5, 0, 0.07, 0x1c1a18, { r: 0.012 }); B.tube([[1.7, 2.5, 0.03], [1.68, 2.55, 0.02], [1.66, 2.6, 0.02]], 0.008, 0x0c0a08, 4); leave();
  const cut = (b) => opt.only || opt.skip ? b.part(keep) : b;
  const bm = cut(B).mesh(flat), mm = cut(M).mesh(shiny);
  thinShadow(bm); thinShadow(mm); bm.castShadow = mm.castShadow = true; bm.receiveShadow = mm.receiveShadow = true;
  if (opt.only) bm.userData.piece = mm.userData.piece = opt.only;
  group.add(bm, mm);
  if (cut(T).n) { const m = cut(T).mesh(varnish); m.castShadow = m.receiveShadow = true; if (opt.only) m.userData.piece = opt.only; group.add(m); }
  if (cut(G).n) { const m = cut(G).mesh(glowing()); if (opt.only) m.userData.piece = opt.only; group.add(m); }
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
  const shades = [], bulbs = [], cone = new THREE.LatheGeometry([[0.328, -0.165], [0.32, -0.142], [0.29, -0.115], [0.215, -0.01], [0.12, 0.085], [0.07, 0.16]].map(q => new THREE.Vector2(...q)), 16), globe = new THREE.SphereGeometry(0.09, 8, 6), gs = ll >= 7 ? 1.6 : 1;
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
    if (ld >= 4) { const L = g.createLinearGradient(0, 0, 0, h); L.addColorStop(0, 'rgba(255,206,120,.26)'); L.addColorStop(0.6, 'rgba(255,190,100,.03)'); g.fillStyle = L; g.fillRect(0, 0, w, h); }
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
  /* a scroll of iron under the arm at each end, a ball on its tip, and eyes where the chain meets the board */
  { const curl = new THREE.TorusGeometry(0.11, 0.014, 5, 14, Math.PI * 1.5), knob = new THREE.SphereGeometry(0.045, 8, 6), eye = new THREE.TorusGeometry(0.03, 0.009, 5, 10); for (const s of [-1, 1]) { bracket.push([curl, placed(s * 1.18, 0.74, 0, 0, s > 0 ? 0 : Math.PI, 0.4)], [knob, placed(s * 1.38, 0.88, 0)], [eye, placed(s * 0.95, 0.6, 0)]); } }
  if (ld >= 4) { const signLamp = glow(0xffc070, 1.2, 0.35); signLamp.position.set(0, 0.3, 0.3); nameG.add(signLamp); for (const x of [-0.6, 0.6]) bracket.push([new THREE.BoxGeometry(0.035, 0.035, 0.36), placed(x, 0.88, 0.17)]); bracket.push([new THREE.CylinderGeometry(0.075, 0.075, 1.7, 6), placed(0, 0.84, 0.36, 0, 0, Math.PI / 2)]); }   // a trough lamp reaching out over the board, which is painted lit from the top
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
export function seatHeight(kind) { return kind === 'stool' ? 0.82 : kind === 'hightop' || kind === 'barrel' ? 0 : kind === 'sofa' ? 0.45 : kind === 'picnic' ? 0.45 : 0.48; }
export function drinkSpot(seat) {
  const d = { e: [0.32, 0], w: [-0.32, 0], n: [0, 0.32], s: [0, -0.32] }[seat.face] || [0, 0];
  if (seat.kind === 'stool') return [seat.x - 0.45, seat.y, 1.18];
  if (seat.kind === 'sofa') return [seat.x, seat.mid[1] - 0.72, 0.44];   // the low table, off the chessboard
  return [seat.x + d[0], seat.y + d[1], seat.stand ? 1.14 : seat.kind === 'picnic' ? 0.8 : 0.84];
}

/* THE THREE SURFACES everything in the room is made of: painted (the sheet in `art.js`, with the grain in the shader),
   polished metal, and what glows. One of each a mesh, whatever stands in it. */
export const painted = (o) => pixelSurface(new THREE.MeshStandardMaterial({ vertexColors: true, map: sheet(canvasTex), ...o }));
export const polished = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.14, metalness: 0.95 });
export const glowing = () => new THREE.MeshBasicMaterial({ vertexColors: true, map: sheet(canvasTex) });
/* Every placed piece, baked. `skip` leaves one out (it is drawn on its own while it rises in). */
export function buildDecor(map, layout, cfg, skip) {
  setTableLevel(layout.lv && layout.lv.tables);
  const group = new THREE.Group();
  const B = new Prop(6000), M = new Prop(3000), G = new Prop(800);
  for (const it of layout.items) {
    if (it.uid === skip) continue;
    const def = cfg.items[it.id]; if (def && !isLate(def)) drawPiece(B, M, G, map, it, def);
  }
  const more = newModels() && NEW.addNew({ B, M, G }, map, layout.items.filter(it => it.uid !== skip && isLate(cfg.items[it.id])), cfg), on = [];
  const mats = [painted({ roughness: 0.62 }), polished(), glowing()];
  [B, M, G].forEach((b, i) => { if (!b.n) return; const m = on[i] = b.mesh(mats[i]); if (i < 2) thinShadow(m); m.castShadow = i < 2; m.receiveShadow = i === 0; group.add(m); });
  if (more) { more.bind(...on); if (more.floor) group.add(more.floor); group.userData.more = more; }
  /* a few lights for pieces that make their own: the fire pit, the mirror ball, the arcade */
  for (const it of layout.items) {
    if (it.uid === skip || it.gx == null) continue;
    const def = cfg.items[it.id]; if (!def) continue;
    const c = cellsOf(def, it);
    if (it.id === 'firepit') { const g = glow(0xff8a2a, 2.2, 0.7); g.position.set(W(c.cx), 0.7, Zof(c.cy)); g.userData.flicker = true; group.add(g); }
    if (it.id === 'arcade') { const g = glow(0x3dd6ff, 1.2, 0.45); g.position.set(W(c.cx), 1.3, Zof(c.cy - 0.4)); group.add(g); }
    if (it.id === 'disco') { const g = glow(0xffffff, 1.4, 0.5); g.position.set(W(c.cx), 2.5, Zof(c.cy)); g.userData.spin = true; group.add(g); }
  }
  return group;
}
/* One piece on its own, for the rise-in and the ghost while placing. */
export function buildPiece(map, it, cfg, ghostColor) {
  const B = new Prop(), M = new Prop(400), G = new Prop(200);
  const late = isLate(cfg.items[it.id]) && NEW ? NEW.addNew({ B, M, G }, map, [it], cfg) : null, on = [];
  if (!isLate(cfg.items[it.id])) drawPiece(B, M, G, map, it, cfg.items[it.id]);
  const group = new THREE.Group();
  const mats = ghostColor != null
    ? [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: ghostColor, transparent: true, opacity: 0.55, depthWrite: false }))
    : [painted({ roughness: 0.62 }), polished(), glowing()];
  [B, M, G].forEach((b, i) => { if (b.n) group.add(on[i] = b.mesh(mats[i])); });
  if (late) { late.bind(...on); late.tick(12.4, null); }   // the dog has its head up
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
  const B = new Prop(1200), X0 = W(-0.2), group = new THREE.Group(), ids = Object.keys(cfg.regulars.list);
  const pen = (y, v0, k = 1) => {
    const Z = Zof(y), P = (u, v, d) => [X0 + d, v0 + v * k, Z - u * k];
    const q = {
      poly: (pts, d, col) => { let A = 0; pts.forEach(([u, v], i) => { const [a, b] = pts[(i + 1) % pts.length]; A += u * b - a * v; }); const L = A < 0 ? pts.slice().reverse() : pts; for (let i = 1; i < L.length - 1; i++) B.tri(P(...L[0], d), P(...L[i], d), P(...L[i + 1], d), col); },
      rect: (u0, u1, v0, v1, d, col) => B.quad(P(u0, v0, d), P(u1, v0, d), P(u1, v1, d), P(u0, v1, d), col),
      disc: (u, v, r, d, col, n = 14) => { for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU; B.tri(P(u, v, d), P(u + Math.cos(a) * r, v + Math.sin(a) * r, d), P(u + Math.cos(b) * r, v + Math.sin(b) * r, d), col); } },
      ring: (u, v, r0, r1, d, col, a0 = 0, a1 = TAU) => { const n = 20; for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n, b = a0 + (a1 - a0) * (k + 1) / n, at = (r, t) => P(u + Math.cos(t) * r, v + Math.sin(t) * r, d); B.quad(at(r0, a), at(r1, a), at(r1, b), at(r0, b), col); } },
      /* a sloped edge all the way round a rectangle, from one size and depth to another */
      bevel: (a, b, d, e, f, g, col) => { const A = [[-a, -b], [a, -b], [a, b], [-a, b]], C = [[-e, -f], [e, -f], [e, f], [-e, f]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; B.quad(P(...A[i], d), P(...A[j], d), P(...C[j], g), P(...C[i], g), col); } },
      /* a flat box: its face, its top and its south end, the three sides the camera can see */
      slab: (u0, u1, v0, v1, d0, d1, col) => { q.rect(u0, u1, v0, v1, d1, col); B.quad(P(u0, v1, d1), P(u1, v1, d1), P(u1, v1, d0), P(u0, v1, d0), col); B.quad(P(u0, v0, d0), P(u0, v0, d1), P(u0, v1, d1), P(u0, v1, d0), col); },
    };
    return q;
  };
  for (const id of mem.keeps) {
    if (only && only !== id) continue;
    const q = pen(keepAt(map, ids.indexOf(id)), 2.96, 1.24), r = cfg.regulars.list[id];
    /* a frame with a bevel and a gilt slip, a felt mount, its brass plate engraved, hung by a wire from a nail */
    q.slab(-0.37, 0.37, -0.34, 0.34, 0, 0.045, 0x3a2014); q.bevel(0.37, 0.34, 0.045, 0.335, 0.305, 0.058, 0x7a4a2a); q.bevel(0.335, 0.305, 0.058, 0.32, 0.29, 0.04, 0xc99a4a); q.rect(-0.32, 0.32, -0.29, 0.29, 0.04, 0x5a3a26); q.rect(-0.3, 0.3, -0.27, 0.27, 0.042, 0x6b4630);
    q.rect(-0.1, 0.1, -0.268, -0.222, 0.046, 0xd8b24a); q.rect(-0.07, 0.07, -0.25, -0.242, 0.048, 0x7a5a18); for (const s of [-1, 1]) q.poly([[s * 0.24, 0.34], [s * 0.24 + 0.012, 0.34], [0.006, 0.425], [-0.006, 0.425]], 0.02, 0xb8bec4); q.disc(0, 0.425, 0.016, 0.03, 0xffd070, 6);
    KEEPS[r.keep.id](q);
  }
  if (!only && mem.coasters.some(c => c)) {
    /* the board: cork in a wood frame, a place for every coaster there is, the ones you have in their colours */
    const q = pen(13.68, 2.42), n = mem.coasters.length, cols = 7, rows = Math.ceil(n / cols), cw = 0.158, ch = 0.158, w = cols * cw / 2 + 0.04, h = rows * ch / 2 + 0.04;
    q.slab(-w - 0.07, w + 0.07, -h - 0.07, h + 0.07, 0, 0.055, 0x3a2014); q.bevel(w + 0.07, h + 0.07, 0.055, w + 0.03, h + 0.03, 0.068, 0x7a4a2a); q.bevel(w + 0.03, h + 0.03, 0.068, w, h, 0.0555, 0x5a3420); q.rect(-w, w, -h, h, 0.056, 0xb98a56);
    for (let k = 0; k < 40; k++) { const u = ((k * 53) % 97 / 97 - 0.5) * w * 1.94, v = ((k * 31) % 89 / 89 - 0.5) * h * 1.94; q.rect(u, u + 0.012, v, v + 0.012, 0.0575, k % 2 ? 0x9a6f40 : 0xd0a26a); }   // the cork's own flecks
    mem.coasters.forEach((c, i) => {
      const u = (i % cols - (cols - 1) / 2) * cw, v = ((rows - 1) / 2 - Math.floor(i / cols)) * ch;
      if (!c) { q.disc(u, v, 0.05, 0.057, 0xa57847, 10); return; }
      q.disc(u, v, 0.074, 0.062, 0xf3e2ba, 14); q.disc(u, v, 0.057, 0.067, c[0], 12); q.disc(u, v, 0.026, 0.072, c[1], 8); q.disc(u, v + 0.055, 0.009, 0.078, i % 3 ? 0xffd24a : 0xe04a3a, 5);
    });
  }
  if (!B.p.length) return group;
  const m = B.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, emissive: 0xffffff, emissiveIntensity: 0 }));
  m.receiveShadow = true; group.add(m);
  return group;
}
