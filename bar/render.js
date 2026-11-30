/* Run The Bar: the renderer. three.js lives behind this one file.
 *
 * The room is built once: the static props are baked into a few vertex
 * coloured meshes (a handful of draw calls for the whole bar), the floor,
 * walls and bar top carry small canvas textures, and the light is practical:
 * pendant lamps over the bar, the neon on the back wall, the TV's glow. The
 * people are one figure (seven boxes and a head), pooled, recoloured per
 * patron. A bought upgrade rises in with a ring of dust.
 *
 * Coordinates: the sim's x (west to east) and y (south to north) on the
 * floor; three's X = x - 4, Z = 7 - y, Y up. The camera sits south and
 * looks north, framed so the whole room fits the screen it is on.
 *
 * This file imports nothing from the game: main.js hands it state. */
import * as THREE from '/assets/vendor/three-0.180.0/three.module.min.js';

const W = (x) => x - 4, Zof = (y) => 7 - y;
const TAU = Math.PI * 2;
const C = {
  floorA: '#43201b', floorB: '#9c8a6c', mat: 0x231a17, brick: '#7c3b2c', mortar: '#3b231c', panel: 0x4a2c1c, wood: 0x6b3f22, woodTop: 0x3a1f12,
  brass: 0xc99a4a, steel: 0xa9b0b5, vinyl: 0xa8262b, chrome: 0xc7ccd1, dark: 0x1a1412, plaster: 0x2d3b33, trim: 0x5e3a22, glass: 0xbfe0f0,
  skin: [0xf2c9a1, 0xd9a47a, 0xa86f48, 0x7a4b2e, 0xf6d7b8], hair: [0x2b1d14, 0x5a3a22, 0xc9a25a, 0x111111, 0x8a4a2a, 0x9a9a9a],
  shirts: [0x3d7fd9, 0xd94f4f, 0xe0a030, 0x6b4fd0, 0x2fa89a, 0xe07ab0, 0x4f8a3a, 0xeeeeee, 0x30475e, 0xb5652e],
  pants: [0x2c3a55, 0x3a3a3a, 0x5b4a36, 0x1f2a44, 0x6a6a72],
};

/* ---------------------------------------------------------------- a vertex coloured batch */
class Batch {
  constructor() { this.p = []; this.c = []; this.k = new THREE.Color(); }
  quad(a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  tri(a, b, c, col) { this.p.push(...a, ...b, ...c); this.k.set(col); for (let i = 0; i < 3; i++) this.c.push(this.k.r, this.k.g, this.k.b); }
  /* a box from x0..x1 (sim), y0..y1 (sim), height h0..h1 */
  box(x0, x1, y0, y1, h0, h1, col, top) {
    const X0 = W(x0), X1 = W(x1), Z0 = Zof(y0), Z1 = Zof(y1);
    this.quad([X0, h1, Z0], [X1, h1, Z0], [X1, h1, Z1], [X0, h1, Z1], top == null ? col : top);
    this.quad([X0, h0, Z0], [X1, h0, Z0], [X1, h1, Z0], [X0, h1, Z0], col);
    this.quad([X1, h0, Z1], [X0, h0, Z1], [X0, h1, Z1], [X1, h1, Z1], col);
    this.quad([X0, h0, Z1], [X0, h0, Z0], [X0, h1, Z0], [X0, h1, Z1], col);
    this.quad([X1, h0, Z0], [X1, h0, Z1], [X1, h1, Z1], [X1, h1, Z0], col);
  }
  cyl(x, y, r, h0, h1, col, n = 10, top) {
    const X = W(x), Z = Zof(y);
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

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
const glowTex = canvasTex(64, 64, (g) => {
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
});
function glow(color, size, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.set(size, size, 1); return s;
}

export function createRenderer(canvas, { map, cfg, upgrades }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const sharp = Math.min(2, window.devicePixelRatio || 1);
  renderer.setPixelRatio(sharp);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x120c0b);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 120);

  /* ---------------------------------------------------------------- light */
  scene.add(new THREE.HemisphereLight(0x8a6a58, 0x20140f, 0.55));
  const key = new THREE.SpotLight(0xffc48a, 90, 26, 0.95, 0.65, 1.1);
  key.position.set(W(4.2), 8.5, Zof(6.5)); key.target.position.set(W(3.2), 0, Zof(8));
  key.castShadow = true; key.shadow.mapSize.set(sharp > 1 ? 2048 : 1024, sharp > 1 ? 2048 : 1024); key.shadow.bias = -0.0004; key.shadow.radius = 4;
  scene.add(key, key.target);
  const pendants = [];
  for (const y of [4.6, 8.0, 11.4]) {
    const L = new THREE.PointLight(0xffa860, 7, 7.5, 1.4); L.position.set(W(2.5), 2.55, Zof(y)); scene.add(L);
    pendants.push({ L, y });
  }

  const flat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.05 });
  const shiny = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.75 });

  /* ---------------------------------------------------------------- the room */
  const floorTex = canvasTex(256, 256, (g, w, h) => {
    const n = 4, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? C.floorA : C.floorB; g.fillRect(i * s, j * s, s, s); }
    /* scuffs */
    for (let k = 0; k < 220; k++) { g.fillStyle = 'rgba(40,20,10,' + (0.04 + Math.random() * 0.08) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 16, 1 + Math.random() * 3); }
  }, [4, 7]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 14.4), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55, metalness: 0.05 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(W(4), 0, Zof(7)); floor.receiveShadow = true; scene.add(floor);
  const brickTex = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = C.mortar; g.fillRect(0, 0, w, h);
    const bw = 32, bh = 14;
    for (let r = 0; r < h / bh; r++) for (let c = -1; c < w / bw + 1; c++) {
      const x = c * bw + (r % 2) * bw / 2, l = 36 + Math.random() * 14;
      g.fillStyle = 'hsl(' + (10 + Math.random() * 10) + ',45%,' + (l * 0.7) + '%)'; g.fillRect(x + 1.5, r * bh + 1.5, bw - 3, bh - 3);
    }
  }, [4, 2]);
  const wallH = 3.4;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(8.4, wallH), new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.9 }));
  back.position.set(W(4), wallH / 2, Zof(14.2)); back.receiveShadow = true; scene.add(back);
  const sideTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#2f4237'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#4a2e1d'; g.fillRect(0, h * 0.55, w, h * 0.45);
    for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, h * 0.55, 2, h * 0.45); }
    g.fillStyle = '#7a5232'; g.fillRect(0, h * 0.53, w, 5);
  }, [6, 1]);
  const sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.85 });
  const west = new THREE.Mesh(new THREE.PlaneGeometry(14.4, wallH), sideMat); west.rotation.y = Math.PI / 2; west.position.set(W(-0.2), wallH / 2, Zof(7)); scene.add(west);
  const east = new THREE.Mesh(new THREE.PlaneGeometry(14.4, wallH), sideMat); east.rotation.y = -Math.PI / 2; east.position.set(W(8.2), wallH / 2, Zof(7)); scene.add(east);

  /* the static props, baked */
  const B = new Batch(), M = new Batch();
  const cn = map.counter;
  /* the bar: a wooden front, a dark top that overhangs, a brass foot rail, the back bar's cabinet */
  B.box(cn.x0, cn.x1, cn.y0, cn.y1, 0, 1.02, C.wood);
  B.box(cn.x0 - 0.08, cn.x1 + 0.18, cn.y0 - 0.12, cn.y1 + 0.12, 1.02, 1.1, C.woodTop);
  for (let y = cn.y0 + 0.4; y < cn.y1; y += 0.8) B.box(cn.x1 - 0.02, cn.x1 + 0.02, y, y + 0.04, 0.1, 1.0, C.trim);
  M.box(cn.x1 + 0.22, cn.x1 + 0.27, cn.y0, cn.y1, 0.22, 0.27, C.brass);
  B.box(0.0, 0.62, 3.0, 13.0, 0, 0.95, C.panel, 0x2a1a12);
  B.box(0.0, 0.32, 3.0, 13.0, 1.4, 1.45, C.trim);
  B.box(0.0, 0.32, 3.0, 13.0, 1.95, 2.0, C.trim);
  /* the back bar mirror, a lit strip, then bottles on two shelves */
  M.box(-0.05, 0.02, 3.2, 12.8, 1.0, 2.6, 0x88939a);
  const bottleCols = [0x3f7a3a, 0x7a3a22, 0xc9a24a, 0x2b4a7a, 0xd8d0c0, 0x5a2a4a, 0x9a5a22];
  let bi = 0;
  for (const h of [1.45, 2.0]) for (let y = 3.3; y < 12.7; y += 0.28) {
    const c = bottleCols[(bi++ * 5) % bottleCols.length], tall = 0.32 + ((bi * 7) % 5) * 0.03;
    M.cyl(0.18, y, 0.07, h, h + tall, c, 6); M.cyl(0.18, y, 0.028, h + tall, h + tall + 0.1, c, 5);
  }
  /* stations along the lane: ice bin, taps, the speed rail, the sink, the register */
  const S = map.stations;
  B.box(1.95, 2.1, S.ice.y - 0.45, S.ice.y + 0.45, 0, 0.9, 0x9aa1a6);
  B.box(cn.x0 + 0.02, cn.x0 + 0.5, S.ice.y - 0.4, S.ice.y + 0.4, 0.98, 1.12, 0xe9f4fa, 0xf4fbff);
  for (const id of ['tap0', 'tap1']) { const s = S[id]; M.box(cn.x0 + 0.1, cn.x0 + 0.24, s.y - 0.08, s.y + 0.08, 1.1, 1.55, C.chrome); }
  M.box(cn.x0 + 0.1, cn.x0 + 0.24, S.tap0.y - 0.08, S.tap1.y + 0.08, 1.5, 1.6, C.chrome);
  B.box(cn.x0 + 0.05, cn.x0 + 0.35, S.shot.y - 0.5, S.shot.y + 0.5, 0.85, 0.98, 0x5a5f64);
  for (let i = 0; i < 4; i++) M.cyl(cn.x0 + 0.2, S.shot.y - 0.36 + i * 0.24, 0.06, 0.98, 1.3, [0xc98a3a, 0xe0e0d0, 0x8a3a22, 0x3a6a3a][i], 6);
  M.box(cn.x0 + 0.02, cn.x0 + 0.55, S.sink.y - 0.4, S.sink.y + 0.4, 1.0, 1.1, C.steel);
  M.cyl(cn.x0 + 0.3, S.sink.y + 0.25, 0.025, 1.1, 1.45, C.chrome, 6);
  B.box(cn.x0 + 0.05, cn.x0 + 0.6, S.phone.y - 0.35, S.phone.y + 0.35, 1.1, 1.45, 0x2a2a2a, 0x3a3a3a);
  B.box(0.05, 0.45, S.phone.y - 0.15, S.phone.y + 0.15, 1.6, 1.85, 0x111111);
  /* stools: chrome post, red vinyl seat */
  for (const y of map.stools) { M.cyl(map.stoolX, y, 0.05, 0, 0.72, C.chrome, 8); M.cyl(map.stoolX, y, 0.22, 0.02, 0.05, C.chrome, 10); B.cyl(map.stoolX, y, 0.26, 0.72, 0.82, C.vinyl, 12); }
  /* two high tops, a coat rack, the door, the windows */
  for (const y of [8.2, 5.2]) { M.cyl(5.9, y, 0.05, 0, 1.05, C.dark, 6); B.cyl(5.9, y, 0.42, 1.05, 1.1, C.woodTop, 14); }
  B.box(7.9, 8.1, 1.6, 2.8, 0, 2.3, 0x3a2416);
  B.box(7.85, 7.95, 1.5, 2.9, 2.3, 2.45, C.trim);
  scene.add(B.mesh(flat), M.mesh(shiny));
  for (const o of scene.children) if (o.isMesh) { o.castShadow = o !== floor; o.receiveShadow = true; }
  /* the windows: night outside, a streetlamp, and headlights that sweep by */
  const winMat = new THREE.MeshBasicMaterial({ color: 0x0d1c33 });
  const wins = [];
  for (const y of [5.5, 9.5]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.3), winMat); w.rotation.y = -Math.PI / 2; w.position.set(W(8.15), 1.9, Zof(y)); scene.add(w);
    const sweep = glow(0xfff2c8, 1.1, 0); sweep.position.set(W(8.1), 1.7, Zof(y)); scene.add(sweep); wins.push({ y, sweep });
  }
  /* the pendants */
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0x1e3a2a, roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe0a8 });
  for (const p of pendants) {
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.3, 14, 1, true), shadeMat); shade.position.set(W(2.5), 2.75, Zof(p.y)); scene.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), bulbMat); bulb.position.set(W(2.5), 2.6, Zof(p.y)); scene.add(bulb);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.9, 4), shadeMat); cord.position.set(W(2.5), 3.3, Zof(p.y)); scene.add(cord);
    const g = glow(0xffb060, 1.6, 0.55); g.position.set(W(2.5), 2.5, Zof(p.y)); scene.add(g);
  }
  /* the neon on the back wall: the bar's name, buzzing */
  const neonTex = canvasTex(512, 128, (g, w, h) => {
    g.font = '900 52px "Arial Rounded MT Bold", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = '#ff3d8b'; g.shadowBlur = 22; g.strokeStyle = '#ff7ab0'; g.lineWidth = 5; g.strokeText('THE CORNER TAP', w / 2, h / 2);
    g.shadowBlur = 8; g.strokeStyle = '#ffe0ee'; g.lineWidth = 1.6; g.strokeText('THE CORNER TAP', w / 2, h / 2);
  });
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  neon.position.set(W(2.6), 2.75, Zof(14.15)); scene.add(neon);
  const neonLight = new THREE.PointLight(0xff3d8b, 3, 6, 1.5); neonLight.position.set(W(2.6), 2.6, Zof(13.5)); scene.add(neonLight);
  /* the OPEN sign by the door: dark until the sign is flipped */
  const openTex = canvasTex(256, 96, (g, w, h) => {
    g.font = '900 60px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = '#3dd6ff'; g.shadowBlur = 18; g.strokeStyle = '#8ae9ff'; g.lineWidth = 4; g.strokeText('OPEN', w / 2, h / 2);
  });
  const openSign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.42), new THREE.MeshBasicMaterial({ map: openTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.12 }));
  openSign.rotation.y = -Math.PI / 2; openSign.position.set(W(8.12), 2.2, Zof(S.sign.y)); scene.add(openSign);
  const openGlow = glow(0x3dd6ff, 1.4, 0); openGlow.position.set(W(8.0), 2.2, Zof(S.sign.y)); scene.add(openGlow);

  /* ---------------------------------------------------------------- the upgrades */
  const ups = {};
  function upgrade(id) {
    const g = new THREE.Group(), b = new Batch(), m = new Batch();
    let anim = null;
    if (id === 'tap3') {
      const s = S.tap2;
      m.box(cn.x0 + 0.1, cn.x0 + 0.24, s.y - 0.08, s.y + 0.08, 1.1, 1.55, C.chrome);
      m.box(cn.x0 + 0.1, cn.x0 + 0.24, s.y - 0.08, S.tap1.y, 1.5, 1.6, C.chrome);
      b.box(cn.x0 + 0.02, cn.x0 + 0.12, s.y - 0.05, s.y + 0.05, 1.55, 1.85, 0x2a160c);
      g.userData.at = [cn.x0 + 0.2, s.y];
    } else if (id === 'jukebox') {
      const x = 7.35, y = map.pads.jukebox.y;
      b.box(x - 0.35, x + 0.35, y - 0.5, y + 0.5, 0, 1.3, 0x5a2a18, 0x7a3a22);
      b.box(x - 0.42, x + 0.36, y - 0.55, y + 0.55, 0, 0.12, 0x2a160c);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, 0.9), new THREE.MeshBasicMaterial({ color: 0xff5ab0 }));
      strip.position.set(W(x - 0.37), 0.85, Zof(y)); g.add(strip);
      const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.7, 16, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0x7a3a22, roughness: 0.4 }));
      arch.rotation.z = Math.PI / 2; arch.rotation.y = Math.PI / 2; arch.position.set(W(x), 1.3, Zof(y)); g.add(arch);
      const L = new THREE.PointLight(0xff5ab0, 2.5, 4, 1.5); L.position.set(W(x - 0.8), 1.2, Zof(y)); g.add(L);
      const gl = glow(0xff5ab0, 1.6, 0.5); gl.position.set(W(x - 0.45), 1.0, Zof(y)); g.add(gl);
      anim = (t) => { const c = strip.material.color; c.setHSL((t * 0.12) % 1, 0.9, 0.6); L.color.copy(c); gl.material.color.copy(c); };
      g.userData.at = [x, y];
    } else if (id === 'tv') {
      const x = map.pads.tv.x, y = 14.05;
      b.box(x - 0.95, x + 0.95, y - 0.12, y + 0.05, 1.9, 3.0, 0x111111);
      const tvCan = document.createElement('canvas'); tvCan.width = 128; tvCan.height = 72;
      const tg = tvCan.getContext('2d'), tvTex = new THREE.CanvasTexture(tvCan); tvTex.colorSpace = THREE.SRGBColorSpace;
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.98), new THREE.MeshBasicMaterial({ map: tvTex }));
      screen.position.set(W(x), 2.45, Zof(y - 0.13)); g.add(screen);
      const L = new THREE.PointLight(0x7ab8ff, 2.5, 6, 1.4); L.position.set(W(x), 2.2, Zof(y - 1.2)); g.add(L);
      let last = -1;
      anim = (t) => {
        const f = Math.floor(t * 8); if (f === last) return; last = f;
        tg.fillStyle = '#2f7d3a'; tg.fillRect(0, 0, 128, 72);
        tg.strokeStyle = 'rgba(255,255,255,.6)'; tg.lineWidth = 1;
        for (let i = 1; i < 6; i++) { tg.beginPath(); tg.moveTo(i * 21, 8); tg.lineTo(i * 21, 64); tg.stroke(); }
        for (let i = 0; i < 11; i++) { const a = t * 0.7 + i * 1.7; tg.fillStyle = i < 5 ? '#e8e8f0' : i < 10 ? '#d94f4f' : '#7a4a22'; tg.fillRect(64 + Math.sin(a) * (30 + i * 2) + Math.sin(t * 0.3) * 18, 36 + Math.cos(a * 1.3) * 18, i === 10 ? 3 : 4, i === 10 ? 2 : 6); }
        tg.fillStyle = 'rgba(0,0,0,.6)'; tg.fillRect(4, 4, 46, 10); tg.fillStyle = '#fff'; tg.font = 'bold 8px sans-serif'; tg.fillText('HOME 14 . 10 AWAY', 6, 12);
        tvTex.needsUpdate = true; L.intensity = 2.2 + Math.sin(t * 13) * 0.4;
      };
      g.userData.at = [x, y - 0.5];
    }
    if (b.p.length) { const mm = b.mesh(flat); mm.castShadow = true; g.add(mm); }
    if (m.p.length) { const mm = m.mesh(shiny); mm.castShadow = true; g.add(mm); }
    /* the group pivots at its foot so it can rise out of the floor */
    const [ax, ay] = g.userData.at, piv = new THREE.Group();
    piv.position.set(W(ax), 0, Zof(ay));
    g.position.set(-W(ax), 0, -Zof(ay));
    piv.add(g); piv.visible = false; scene.add(piv);
    return { piv, anim, rise: -1 };
  }
  for (const id of upgrades) ups[id] = upgrade(id);

  /* ---------------------------------------------------------------- pads (after hours) */
  const pads = {};
  for (const id of upgrades) {
    const u = cfg.economy.upgrades[id], p = map.pads[id];
    const tex = canvasTex(256, 256, (g, w, h) => {
      g.strokeStyle = 'rgba(255,214,120,.95)'; g.lineWidth = 10; g.setLineDash([22, 14]);
      g.beginPath(); g.roundRect(10, 10, w - 20, h - 20, 36); g.stroke();
      g.fillStyle = 'rgba(30,18,10,.55)'; g.fill();
      g.fillStyle = '#ffe2a0'; g.font = '800 40px system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText(u.name.toUpperCase(), w / 2, 112);
      g.font = '900 56px system-ui, sans-serif'; g.fillText('$' + u.cost, w / 2, 182);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(W(p.x), 0.02, Zof(p.y)); m.visible = false; scene.add(m);
    pads[id] = m;
  }

  /* ---------------------------------------------------------------- dust */
  const dustTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 30, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,240,220,.95)'); r.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const puffs = [];
  for (let i = 0; i < 36; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, color: 0xd8c4a8, transparent: true, depthWrite: false, opacity: 0 })); m.visible = false; scene.add(m); puffs.push({ m, t0: -1 }); }
  let clock = 0;
  function dust(x, y, r) {
    let k = 0;
    for (const p of puffs) {
      if (p.t0 >= 0) continue;
      const a = k / 12 * TAU; k++;
      p.t0 = clock; p.x = W(x) + Math.cos(a) * r * 0.3; p.z = Zof(y) + Math.sin(a) * r * 0.3; p.vx = Math.cos(a) * r * 1.2; p.vz = Math.sin(a) * r * 1.2; p.m.visible = true;
      if (k >= 12) break;
    }
  }

  /* ---------------------------------------------------------------- people */
  const box = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, -h / 2, 0); return g; };
  const G = { torso: box(0.52, 0.58, 0.32), leg: box(0.19, 0.5, 0.2), arm: box(0.15, 0.48, 0.16), head: new THREE.SphereGeometry(0.27, 14, 10), hair: new THREE.SphereGeometry(0.285, 14, 7, 0, TAU, 0, Math.PI * 0.52), apron: box(0.44, 0.5, 0.04), eyes: (() => { const a = new THREE.BoxGeometry(0.05, 0.08, 0.05); a.translate(-0.09, 0, 0); const b = new THREE.BoxGeometry(0.05, 0.08, 0.05); b.translate(0.09, 0, 0); const g = new THREE.BufferGeometry(); const pa = a.attributes.position.array, pb = b.attributes.position.array, na = a.attributes.normal.array, nb = b.attributes.normal.array; const ia = a.index.array, ib = b.index.array; g.setAttribute('position', new THREE.Float32BufferAttribute([...pa, ...pb], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([...na, ...nb], 3)); g.setIndex([...ia, ...Array.from(ib, i => i + pa.length / 3)]); return g; })(), glass: new THREE.CylinderGeometry(0.05, 0.04, 0.16, 8) };
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1a1010 });
  function makeFigure(bartender) {
    const mats = { shirt: new THREE.MeshStandardMaterial({ roughness: 0.8 }), pants: new THREE.MeshStandardMaterial({ roughness: 0.85 }), skin: new THREE.MeshStandardMaterial({ roughness: 0.6 }), hair: new THREE.MeshStandardMaterial({ roughness: 0.9 }) };
    const root = new THREE.Group(), hips = new THREE.Group(), body = new THREE.Group();
    root.add(hips); hips.position.y = 0.92; hips.add(body);
    const torso = new THREE.Mesh(G.torso, mats.shirt); torso.position.y = 0.56; body.add(torso);
    const head = new THREE.Mesh(G.head, mats.skin); head.position.y = 0.86; body.add(head);
    const hair = new THREE.Mesh(G.hair, mats.hair); hair.position.y = 0.9; body.add(hair);
    const eyes = new THREE.Mesh(G.eyes, eyeMat); eyes.position.set(0, 0.88, 0.235); body.add(eyes);
    const legL = new THREE.Mesh(G.leg, mats.pants), legR = new THREE.Mesh(G.leg, mats.pants);
    legL.position.set(-0.11, 0.02, 0); legR.position.set(0.11, 0.02, 0); hips.add(legL, legR);
    const armL = new THREE.Mesh(G.arm, mats.shirt), armR = new THREE.Mesh(G.arm, mats.shirt);
    armL.position.set(-0.345, 0.55, 0); armR.position.set(0.345, 0.55, 0); body.add(armL, armR);
    const glass = new THREE.Mesh(G.glass, new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.2, transparent: true, opacity: 0.85 }));
    glass.position.set(0, -0.48, 0.08); armR.add(glass); glass.visible = false;
    let apron = null;
    if (bartender) { apron = new THREE.Mesh(G.apron, new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.9 })); apron.position.set(0, 0.12, 0.15); body.add(apron); }
    root.traverse(o => { if (o.isMesh) o.castShadow = true; });
    root.visible = false; scene.add(root);
    return { root, hips, body, head, hair, legL, legR, armL, armR, glass, mats, x: 0, y: 0, yaw: 0, seen: false, id: 0 };
  }
  function dress(f, seed, bartender) {
    const pick = (arr, k) => arr[((seed >>> k) & 0xffff) % arr.length];
    f.mats.shirt.color.setHex(bartender ? 0xf3efe6 : pick(C.shirts, 0));
    f.mats.pants.color.setHex(bartender ? 0x22252b : pick(C.pants, 3));
    f.mats.skin.color.setHex(pick(C.skin, 6));
    f.mats.hair.color.setHex(pick(C.hair, 9));
    f.hair.scale.set(1, (seed >>> 12) & 1 ? 1.25 : 1, 1);
  }
  const me = makeFigure(true); dress(me, 4242, true); me.root.visible = true;
  const pool = [], byId = new Map();
  for (let i = 0; i < 16; i++) pool.push(makeFigure(false));
  /* drinks on the bar in front of each stool */
  const barGlass = map.stools.map(y => {
    const m = new THREE.Mesh(G.glass, new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.2, transparent: true, opacity: 0.85 }));
    m.position.set(W(cn.x1 - 0.15), 1.18, Zof(y)); m.visible = false; scene.add(m); return m;
  });

  /* ---------------------------------------------------------------- framing */
  const target = new THREE.Vector3(W(3.75), 0.6, Zof(7.0));
  const PITCH = 47 * Math.PI / 180;
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tv = Math.tan(camera.fov * Math.PI / 360), th = tv * camera.aspect;
    /* the room and a margin: 9 metres across, and the room's depth as seen plus the HUD above and below */
    const dW = 4.15 / th, dH = (14 * Math.sin(PITCH) + 3.4 * Math.cos(PITCH)) / 2 / tv * 1.18;
    const D = Math.max(dW, dH);
    camera.position.set(target.x, target.y + Math.sin(PITCH) * D, target.z + Math.cos(PITCH) * D);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
  }
  resize();

  const v = new THREE.Vector3(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2();
  function project(x, y, h, out) {
    v.set(W(x), h, Zof(y)).project(camera);
    out.x = (v.x + 1) / 2 * canvas.clientWidth; out.y = (1 - v.y) / 2 * canvas.clientHeight; out.on = v.z < 1;
    return out;
  }
  function unproject(sx, sy) {
    ndc.set(sx / canvas.clientWidth * 2 - 1, -(sy / canvas.clientHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.ray.intersectPlane(plane, v);
    return hit ? { x: hit.x + 4, y: 7 - hit.z } : null;
  }

  /* ---------------------------------------------------------------- a frame */
  const DRINK_COL = {}; for (const k in cfg.drinks) DRINK_COL[k] = new THREE.Color(cfg.drinks[k].color);
  const STAGE_SWAY = { fresh: 0, chatty: 0.03, loud: 0.07, sloppy: 0.14, done: 0.05 };
  let lastT = 0, seenFx = 0;
  function pose(f, x, y, yaw, mode, t, sway, dt) {
    const k = f.seen ? Math.min(1, dt * 14) : 1;
    f.x += (x - f.x) * k; f.y += (y - f.y) * k;
    let dy = yaw - f.yaw; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU;
    f.yaw += dy * (f.seen ? Math.min(1, dt * 10) : 1);
    f.seen = true;
    f.root.position.set(W(f.x), 0, Zof(f.y)); f.root.rotation.y = f.yaw;
    const s = Math.sin(t * 9);
    f.hips.position.y = 0.92; f.body.rotation.set(0, 0, 0); f.legL.rotation.set(0, 0, 0); f.legR.rotation.set(0, 0, 0);
    f.armL.rotation.set(0, 0, 0); f.armR.rotation.set(0, 0, 0); f.head.rotation.set(0, 0, 0);
    if (mode === 'walk') {
      f.legL.rotation.x = s * 0.6; f.legR.rotation.x = -s * 0.6; f.armL.rotation.x = -s * 0.45; f.armR.rotation.x = s * 0.45; f.hips.position.y = 0.92 + Math.abs(s) * 0.03;
    } else if (mode === 'sit') {
      f.hips.position.y = 0.86; f.legL.rotation.x = -1.35; f.legR.rotation.x = -1.35; f.armL.rotation.x = -0.9; f.armR.rotation.x = -0.9;
    } else if (mode === 'head-down') {
      f.hips.position.y = 0.86; f.legL.rotation.x = -1.35; f.legR.rotation.x = -1.35; f.body.rotation.x = 0.75; f.armL.rotation.x = -1.6; f.armR.rotation.x = -1.6;
    } else if (mode === 'pour') {
      f.armR.rotation.x = -1.3; f.armL.rotation.x = -0.6;
    } else if (mode === 'carry') {
      f.armR.rotation.x = -1.0;
    }
    if (sway) { f.body.rotation.z = Math.sin(t * 2.1 + f.id) * sway; f.head.rotation.z = Math.sin(t * 1.7 + f.id) * sway * 1.5; }
  }

  function draw(S, ctx, time, events) {
    const dt = Math.min(0.1, time - lastT || 0.016); lastT = time; clock = time;
    const P = S.player;
    /* the bartender */
    const pmode = P.walking ? 'walk' : P.at ? 'pour' : P.carry ? 'carry' : 'stand';
    let pyaw = Math.PI / 2;
    if (P.walking && P.path.length) { const [tx, ty] = P.path[0]; if (Math.abs(tx - P.x) + Math.abs(ty - P.y) > 0.02) pyaw = Math.atan2(tx - P.x, P.y - ty); else pyaw = me.yaw; }
    pose(me, P.x, P.y, pyaw, pmode, time, 0, dt);
    if (P.carry || P.pouring) { me.glass.visible = true; me.glass.material.color.copy(DRINK_COL[P.carry ? P.carry.d : ctx.map.stations[P.at].drink]); me.glass.scale.y = P.pouring ? Math.max(0.15, Math.min(1, P.fill)) : 1; }
    else me.glass.visible = false;
    /* the patrons */
    const live = new Set();
    for (const p of S.patrons) {
      live.add(p.id);
      let f = byId.get(p.id);
      if (!f) { f = pool.find(o => !o.root.visible); if (!f) continue; f.id = p.id; f.seen = false; dress(f, p.look, false); byId.set(p.id, f); f.root.visible = true; }
      const stage = p.buzz >= cfg.buzz.done ? 'done' : p.buzz >= cfg.buzz.sloppy ? 'sloppy' : p.buzz >= cfg.buzz.loud ? 'loud' : p.buzz >= cfg.buzz.chatty ? 'chatty' : 'fresh';
      const seated = p.stool >= 0 && p.state !== 'in';
      let x = p.x, yaw = -Math.PI / 2, mode = 'stand';
      if (seated) { x = p.x + 0.05; mode = stage === 'done' ? 'head-down' : 'sit'; }
      else if (p.path.length) { const [tx, ty] = p.path[0]; yaw = Math.atan2(tx - p.x, p.y - ty); mode = 'walk'; }
      else yaw = 0;
      pose(f, x, p.y, yaw, mode, time + p.id, STAGE_SWAY[stage] + (mode === 'walk' && stage === 'sloppy' ? 0.1 : 0), dt);
      if (seated && stage === 'loud' && Math.sin(time * 3 + p.id) > 0.6) f.armR.rotation.x = -2.6;
    }
    for (const [id, f] of byId) if (!live.has(id)) { f.root.visible = false; byId.delete(id); }
    /* drinks on the bar */
    for (let i = 0; i < barGlass.length; i++) {
      const id = S.stools[i], p = id ? S.patrons.find(o => o.id === id) : null, m = barGlass[i];
      if (p && p.state === 'drink') {
        const d = p.lastDrink || 'lager';
        m.visible = true; m.material.color.copy(DRINK_COL[d] || DRINK_COL.lager);
        m.scale.y = Math.max(0.2, Math.min(1, p.t / 12));
      } else m.visible = false;
    }
    /* the open sign and the windows */
    const open = S.phase === 'service' || S.phase === 'last';
    const o = open ? 0.95 + Math.sin(time * 40) * 0.03 : 0.12;
    openSign.material.opacity += (o - openSign.material.opacity) * Math.min(1, dt * 6); openGlow.material.opacity = (openSign.material.opacity - 0.12) * 0.6;
    neon.material.opacity = 0.92 + (Math.sin(time * 31) > 0.97 ? -0.4 : 0);
    for (const w of wins) { const ph = (time * 0.13 + w.y * 0.17) % 1; w.sweep.material.opacity = ph < 0.12 ? Math.sin(ph / 0.12 * Math.PI) * 0.7 : 0; w.sweep.position.z = Zof(w.y) + (ph / 0.12 - 0.5) * 2; }
    pendants.forEach((p, i) => { p.L.intensity = 7 + Math.sin(time * 1.3 + i) * 0.25; });
    /* upgrades: shown when built; a new one rises with a little overshoot and a ring of dust */
    for (const id in ups) {
      const u = ups[id], built = !!S.built[id];
      if (built && !u.piv.visible) {
        u.piv.visible = true;
        if (u.rise === -2) { u.piv.scale.set(1, 1, 1); } else { u.rise = time; dust(u.piv.position.x + 4, 7 - u.piv.position.z, 1.4); }
      }
      if (!built) { u.piv.visible = false; continue; }
      if (u.rise >= 0) {
        const t = (time - u.rise) / 0.8;
        const e = t >= 1 ? 1 : 1 - Math.pow(1 - t, 3) + Math.sin(t * Math.PI) * 0.12;
        u.piv.scale.set(1, Math.max(0.01, e), 1);
        if (t >= 1) u.rise = -1;
      }
      if (u.anim) u.anim(time);
    }
    for (const id in pads) pads[id].visible = S.phase === 'after' && !S.built[id];
    for (const id in pads) if (pads[id].visible) pads[id].material.opacity = 0.75 + Math.sin(time * 3) * 0.2;
    /* dust */
    for (const p of puffs) {
      if (p.t0 < 0) continue;
      const t = (time - p.t0) / 0.9;
      if (t >= 1) { p.t0 = -1; p.m.visible = false; continue; }
      p.m.position.set(p.x + p.vx * t, 0.15 + t * 0.5, p.z + p.vz * t);
      const s = 0.4 + t * 0.9; p.m.scale.set(s, s, 1); p.m.material.opacity = (1 - t) * 0.8;
    }
    renderer.render(scene, camera);
  }
  /* the first frame shows what is already built without rising (a returning bar) */
  function settle(built) { for (const id in ups) if (built[id]) { ups[id].rise = -2; } }
  return {
    draw, resize, project, unproject, settle, dust,
    info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles }),
  };
}
