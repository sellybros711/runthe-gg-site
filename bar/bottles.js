/* Run The Pub: real bottles, and the bottles your bar actually has.
 *
 * The owner, 2026-12-03: "The bottles on the bar and around the scene don't look realistic at all. I want them
 * to look like real alcohol bottles and what is in stock should actually reflect what you have in stock."
 *
 * SHAPES. Every bottle is turned from a profile the way a glassblower's would be: a square whiskey with short
 * shoulders, a round bourbon under red wax, a tall slim vodka, a hexagonal gin, a squat rum, a tequila that
 * tapers to a cork, a liqueur, a cognac decanter, a Bordeaux wine bottle under its foil and a heavy sparkling
 * bottle. Each has its glass, the liquid inside to its level, a label with its name and a cap.
 *
 * STOCK. stockOf() reads the bar: what each open line pours tonight, the ingredients its recipes use, and
 * everything else you have stocked. The open bottle of each sits where it is poured (the shot well, the
 * speed rail, the cocktail station, the top shelf, the wine fridge) and goes down as you pour it; the full
 * spares stand on the back bar. A new pub has one whiskey. Its shelves fill as you stock them.
 *
 * Drawing only: the levels come from the sim's count of what was poured tonight (S.used). */
import * as THREE from '/assets/vendor/three-0.180.0/three.module.min.js';

/* a profile is [radius, height] from the base up, for a bottle one unit tall; `seg` is how many sides it
   is turned with (4 is square, 6 is hexagonal), `top` is where the glass ends and the cap begins, `body` is
   where the shoulder starts (the liquid's full line), `cap` is [radius, height, colour], `h` its real height */
export const STYLES = {
  whiskey: { h: 0.27, seg: 4, body: 0.62, top: 0.93, glass: 0xf2efe6, label: [0.2, 0.55], lab: '#151515', ink: '#f2e6c8', cap: [0.065, 0.08, 0x111111],
    p: [[0, 0], [0.17, 0], [0.18, 0.01], [0.18, 0.62], [0.16, 0.68], [0.07, 0.74], [0.055, 0.78], [0.055, 0.9], [0.06, 0.91], [0.06, 0.93], [0, 0.93]] },
  bourbon: { h: 0.3, seg: 24, body: 0.58, top: 0.9, glass: 0xf2efe6, label: [0.18, 0.5], lab: '#f2e6c8', ink: '#3a1a0e', cap: [0.065, 0.11, 0x9a1a1a],
    p: [[0, 0], [0.16, 0], [0.17, 0.015], [0.17, 0.58], [0.15, 0.66], [0.08, 0.72], [0.05, 0.76], [0.05, 0.9], [0, 0.9]] },
  vodka: { h: 0.33, seg: 24, body: 0.7, top: 0.93, glass: 0xf4f8fa, label: [0.25, 0.55], lab: '#e8eef4', ink: '#1a2a6a', cap: [0.05, 0.08, 0xc7ccd1],
    p: [[0, 0], [0.13, 0], [0.14, 0.02], [0.14, 0.7], [0.12, 0.76], [0.05, 0.82], [0.045, 0.86], [0.045, 0.93], [0, 0.93]] },
  gin: { h: 0.28, seg: 6, body: 0.5, top: 0.86, glass: 0xcfe8ee, label: [0.18, 0.44], lab: '#f4f0e0', ink: '#1a4a3a', cap: [0.06, 0.12, 0xa02020],
    p: [[0, 0], [0.19, 0], [0.2, 0.02], [0.2, 0.5], [0.17, 0.58], [0.07, 0.66], [0.05, 0.7], [0.05, 0.86], [0, 0.86]] },
  rum: { h: 0.29, seg: 24, body: 0.5, top: 0.86, glass: 0xf2efe6, label: [0.15, 0.44], lab: '#e8d0a0', ink: '#4a1a0a', cap: [0.06, 0.12, 0x1a1a1a],
    p: [[0, 0], [0.17, 0], [0.18, 0.03], [0.18, 0.5], [0.16, 0.6], [0.1, 0.68], [0.055, 0.72], [0.05, 0.86], [0, 0.86]] },
  tequila: { h: 0.3, seg: 24, body: 0.55, top: 0.84, glass: 0xf4f8fa, label: [0.14, 0.44], lab: '#f4ecd8', ink: '#2a5a2a', cap: [0.07, 0.16, 0xc9a06a],
    p: [[0, 0], [0.17, 0], [0.17, 0.04], [0.14, 0.55], [0.1, 0.66], [0.06, 0.72], [0.05, 0.84], [0, 0.84]] },
  liqueur: { h: 0.3, seg: 24, body: 0.55, top: 0.9, glass: 0xf2efe6, label: [0.2, 0.48], lab: '#f6f0dc', ink: '#6a1a12', cap: [0.05, 0.1, 0xd8b04a],
    p: [[0, 0], [0.15, 0], [0.16, 0.02], [0.16, 0.55], [0.13, 0.62], [0.06, 0.68], [0.04, 0.74], [0.04, 0.9], [0, 0.9]] },
  cognac: { h: 0.24, seg: 24, body: 0.4, top: 0.8, glass: 0xf4ecdc, label: [0.14, 0.3], lab: '#1a1208', ink: '#e8c070', cap: [0.07, 0.14, 0xd8b04a],
    p: [[0, 0], [0.2, 0], [0.24, 0.12], [0.25, 0.32], [0.2, 0.5], [0.08, 0.6], [0.05, 0.66], [0.05, 0.8], [0, 0.8]] },
  vermouth: { h: 0.31, seg: 24, body: 0.6, top: 0.96, glass: 0x8aa078, label: [0.2, 0.5], lab: '#f4ecd8', ink: '#5a1a12', cap: [0.05, 0.16, 0xc9a24a],
    p: [[0, 0], [0.125, 0], [0.13, 0.015], [0.13, 0.6], [0.12, 0.66], [0.06, 0.74], [0.045, 0.78], [0.045, 0.96], [0, 0.96]] },
  wine: { h: 0.31, seg: 24, body: 0.6, top: 0.96, glass: 0x1e3a22, dark: true, label: [0.2, 0.5], lab: '#f4ecd8', ink: '#3a0e14', cap: [0.05, 0.18, 0x7a1424],
    p: [[0, 0], [0.125, 0], [0.13, 0.015], [0.13, 0.6], [0.12, 0.66], [0.06, 0.74], [0.045, 0.78], [0.045, 0.96], [0, 0.96]] },
  sparkling: { h: 0.31, seg: 24, body: 0.52, top: 0.94, glass: 0x1a3020, dark: true, label: [0.16, 0.44], lab: '#f2e6c0', ink: '#3a2a0a', cap: [0.058, 0.24, 0xd8b04a],
    p: [[0, 0], [0.14, 0], [0.145, 0.02], [0.145, 0.52], [0.12, 0.62], [0.07, 0.72], [0.05, 0.78], [0.05, 0.94], [0, 0.94]] },
};

/* a drink or an ingredient's bottle: its shape, and the stock key it shares (the bourbon on the rocks and the
   bourbon in an Old Fashioned are one bottle) */
const SAME = { shot: 'whiskey', tequila: 'tequila', bourbon: 'bourbon', rye: 'rye', prosecco: 'bubbly' };
const DRINK_STYLE = { shot: 'whiskey', tequila: 'tequila', cinnamon: 'liqueur', bourbon: 'bourbon', scotch: 'whiskey', irish: 'whiskey', rye: 'bourbon', mezcal: 'tequila', cognac: 'cognac' };
export function bottleFor(cfg, id, isIngredient) {
  if (isIngredient) {
    const I = cfg.ingredients[id]; if (!I || !I.bottle) return null;
    return { key: id, name: I.name, color: I.color, style: I.bottle === 'wine' ? 'sparkling' : I.bottle };
  }
  const D = cfg.drinks[id]; if (!D) return null;
  if (D.kind === 'wine') return { key: SAME[id] || id, name: D.short || D.name, color: D.color, style: D.fizz ? 'sparkling' : 'wine', red: new THREE.Color(D.color).getHSL({}).l < 0.4 };
  if (D.kind === 'shot' || D.kind === 'rocks') return { key: SAME[id] || id, name: D.short || D.name, color: D.color, style: DRINK_STYLE[id] || 'whiskey' };
  return null;
}
/* how many pours a bottle holds */
const POURS = { wine: 5, sparkling: 6 };
export const poursOf = (style) => POURS[style] || 16;

/* What the bar has, tonight: { key: { name, color, style, where, at, used } }. `where` is the station the open
   bottle stands at (null when it is only stocked), `at` its line's y. */
export function stockOf(cfg, map, built, layout, used) {
  const n = {}; for (const id in used || {}) { const k = SAME[id] || id; n[k] = (n[k] || 0) + used[id]; }
  const out = {}, add = (b, where, at) => {
    if (!b) return;
    const o = out[b.key] || (out[b.key] = { ...b, where: null, at: 0, used: n[b.key] || 0 });
    if (where && !o.where) { o.where = where; o.at = at; }
  };
  for (const id in map.stations) {
    const st = map.stations[id];
    if (!st.drink || st.drink === 'water' || (st.needs && !built[st.needs])) continue;
    const D = cfg.drinks[st.drink], line = cfg.menu.lines[id];
    if (D.recipe) { for (const [ing] of D.recipe) add(bottleFor(cfg, ing, true), line, st.y); }
    else add(bottleFor(cfg, st.drink), line, st.y);
  }
  for (const d of layout.stocked || []) add(bottleFor(cfg, d));
  return out;
}

/* ---------------------------------------------------------------- building them */
const V2 = (r, y) => new THREE.Vector2(r, y);
/* `low` is for the room: a bottle there is a dozen dots tall, and twelve sides look as round as twenty four. The pour is up
   close and keeps them all. */
const geoCache = new Map(), LOW = 11;
/* the glass, the liquid at a level (0 to 1 of the body), the cap, and the label, for one style, one unit tall */
function parts(style, low) {
  const key = style + (low ? '-' : ''); if (geoCache.has(key)) return geoCache.get(key);
  const s = STYLES[style], seg = low ? Math.min(LOW, s.seg) : s.seg, phi = s.seg === 4 ? Math.PI / 4 : s.seg === 6 ? Math.PI / 6 : 0;
  const glass = new THREE.LatheGeometry(s.p.map(([r, y]) => V2(r, y)), seg, phi);
  const [cr, ch] = s.cap;
  const cap = new THREE.CylinderGeometry(cr * (style === 'tequila' ? 1.15 : 1), cr, ch, low ? 8 : 16); cap.translate(0, s.top + ch / 2 - 0.01, 0);
  /* the label: a flat panel on a square or six sided bottle, a curved band on a round one, facing +x */
  const [l0, l1] = s.label, rAt = s.p.find(q => q[1] >= (l0 + l1) / 2)[0];
  let label;
  if (s.seg <= 6) {
    const face = rAt * Math.cos(Math.PI / s.seg) + 0.004, w = 2 * rAt * Math.sin(Math.PI / s.seg) * 0.86;
    label = new THREE.PlaneGeometry(w, l1 - l0); label.rotateY(Math.PI / 2); label.translate(face, (l0 + l1) / 2, 0);
  } else {
    label = new THREE.CylinderGeometry(rAt + 0.004, rAt + 0.004, l1 - l0, low ? 5 : 16, 1, true, Math.PI / 2 - 0.95, 1.9);
    label.translate(0, (l0 + l1) / 2, 0);
  }
  const out = { glass, cap, label, s };
  geoCache.set(key, out);
  return out;
}
/* the liquid inside, cut at its level: the glass's profile pulled in, from the base to the level */
function liquidGeo(style, level, low) {
  const s = STYLES[style], y0 = 0.02, y1 = y0 + Math.max(0.02, Math.min(1, level)) * (s.body - y0);
  /* the glass's radius at a height, from its profile */
  const rAt = (y) => { for (let i = 1; i < s.p.length; i++) { const [r0, a] = s.p[i - 1], [r1, b] = s.p[i]; if (y <= b && b > a) return r0 + (r1 - r0) * (y - a) / (b - a); } return s.p[s.p.length - 2][0]; };
  const ys = [y0]; for (const [, y] of s.p) if (y > y0 && y < y1) ys.push(y); ys.push(y1);
  const pts = [V2(0, y0)].concat(ys.map(y => V2(rAt(y) * 0.9, y)), [V2(0, y1)]);
  return new THREE.LatheGeometry(pts, low ? Math.min(LOW, s.seg) : s.seg, s.seg === 4 ? Math.PI / 4 : s.seg === 6 ? Math.PI / 6 : 0);
}

/* the label art: a name on the style's label colours, with a band and a rule, drawn into one cell */
function drawLabel(g, x, y, w, h, b) {
  const s = STYLES[b.style];
  g.fillStyle = s.lab; g.fillRect(x, y, w, h);
  g.fillStyle = b.style === 'wine' ? (b.red ? '#7a1424' : '#c9a24a') : s.ink; g.fillRect(x, y + h * 0.08, w, h * 0.09); g.fillRect(x, y + h * 0.83, w, h * 0.05);
  g.strokeStyle = s.ink; g.lineWidth = 2; g.strokeRect(x + 6, y + h * 0.22, w - 12, h * 0.56);
  g.fillStyle = s.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  const words = b.name.toUpperCase().split(' ');
  const lines = words.length > 1 && b.name.length > 9 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [b.name.toUpperCase()];
  let fs = 30; g.font = '900 ' + fs + 'px Georgia, serif';
  while (fs > 12 && lines.some(l => g.measureText(l).width > w - 18)) { fs -= 2; g.font = '900 ' + fs + 'px Georgia, serif'; }
  lines.forEach((l, i) => g.fillText(l, x + w / 2, y + h * 0.5 + (i - (lines.length - 1) / 2) * fs * 1.05));
}

/* push one geometry's triangles, placed by a matrix, into merged arrays with a colour (and the label's cell) */
function pushGeo(acc, geo, m, col, cell) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(m); acc.p.push(v.x, v.y, v.z);
    v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); acc.n.push(v.x, v.y, v.z);
    acc.c.push(col.r, col.g, col.b);
    if (cell) acc.uv.push(cell[0] + uv.getX(i) * cell[2], cell[1] + uv.getY(i) * cell[2]);
  }
  if (g !== geo) g.dispose();
}
function meshOf(acc, mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(acc.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(acc.n, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(acc.c, 3));
  if (acc.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(acc.uv, 2));
  return new THREE.Mesh(g, mat);
}

/* A set of bottles drawn as four meshes (glass, liquid, caps, labels), whatever how many there are.
   set(list) takes [{ style, name, color, red, level, x, y, z, yaw, s }] in world units and rebuilds. */
export function createBottleSet(env, low) {
  const group = new THREE.Group();
  const glassMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.22, depthWrite: false, envMapIntensity: 2.6, side: THREE.DoubleSide });
  const darkMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: 0.9, envMapIntensity: 2 });
  const liqMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.88, emissive: 0x2a1404, emissiveIntensity: 0.3 });
  const capMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.45 });
  const can = document.createElement('canvas'); can.width = can.height = 1024;
  const tex = new THREE.CanvasTexture(can); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const labMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, side: THREE.DoubleSide });
  if (env) for (const m of [glassMat, darkMat]) m.envMap = env;
  let meshes = [];
  function set(list) {
    for (const m of meshes) { group.remove(m); m.geometry.dispose(); }
    meshes = [];
    if (!list.length) return;
    const acc = () => ({ p: [], n: [], c: [], uv: [] });
    const G = acc(), Dk = acc(), L = acc(), C = acc(), Lb = acc();
    const g2 = can.getContext('2d'); g2.clearRect(0, 0, 1024, 1024);
    const cells = new Map(), col = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(), at = new THREE.Vector3();
    for (const b of list) {
      const pr = parts(b.style, low), s = pr.s, k = b.s || s.h;
      m.compose(at.set(b.x, b.y, b.z), q.setFromAxisAngle(up, b.yaw || 0), sc.set(k, k, k));
      pushGeo(s.dark ? Dk : G, pr.glass, m, col.setHex(s.glass));
      if (b.level > 0.01) pushGeo(L, liquidGeo(b.style, b.level, low), m, col.set(b.color));
      pushGeo(C, pr.cap, m, col.setHex(b.style === 'wine' ? (b.red ? 0x7a1424 : 0xc9a24a) : s.cap[2]));
      /* one label cell per name, 8 by 8 in the atlas */
      const lk = b.style + ':' + b.name;
      if (!cells.has(lk) && cells.size < 64) {
        const i = cells.size, cx = (i % 8) * 128, cy = Math.floor(i / 8) * 128;
        drawLabel(g2, cx, cy, 128, 128, b);
        cells.set(lk, [cx / 1024, 1 - (cy + 128) / 1024, 128 / 1024]);
      }
      const cell = cells.get(lk) || [0, 0, 0];
      pushGeo(Lb, pr.label, m, col.setHex(0xffffff), cell);
    }
    tex.needsUpdate = true;
    for (const [a, mat, shadow] of [[L, liqMat, false], [C, capMat, true], [Lb, labMat, false], [Dk, darkMat, true], [G, glassMat, false]]) {
      if (!a.p.length) continue;
      const mesh = meshOf(a, mat); mesh.castShadow = shadow; mesh.renderOrder = mat === glassMat ? 2 : 0;
      group.add(mesh); meshes.push(mesh);
    }
  }
  return { group, set };
}

/* One bottle as its own group, for the pour view: the same glass, liquid, cap and label, with its own
   small label, so it can tip. Its base sits at y 0. */
export function oneBottle(env) {
  const set = createBottleSet(env);
  let key = '';
  function show(b) {
    const k = b.style + b.name + b.color + (b.level || 1).toFixed(2);
    if (k === key) return; key = k;
    set.set([{ ...b, x: 0, y: 0, z: 0, yaw: b.yaw || 0, s: 1, level: b.level == null ? 0.9 : b.level }]);
  }
  return { group: set.group, show, top: (style) => STYLES[style].top + STYLES[style].cap[1] };
}
