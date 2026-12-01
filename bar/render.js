/* Run The Bar: the renderer. three.js lives behind this file, room.js and pov.js.
 *
 * The room and the decor are built from the layout (room.js) and rebuilt
 * only when it changes, which is after hours. People are one figure drawn
 * with instanced parts, so the whole crowd is about ten draw calls however
 * big the bar gets. A bought upgrade or a placed piece rises in with dust.
 *
 * The camera sits south and looks north. In a room wider than the screen it
 * follows the bartender, and a drag pans it. At a tap or the speed rail it
 * swoops down into the pour (pov.js), and back out when the drink is poured.
 *
 * This file imports nothing from the game's rules: main.js hands it state. */
import * as THREE from '/assets/vendor/three-0.180.0/three.module.min.js';
import { W, Zof, LOOK, Batch, glow, canvasTex, buildRoom, buildDecor, buildPiece, seatHeight, drinkSpot } from './room.js?v=4';
import { createPov } from './pov.js?v=7';
import { buildMap, cellsOf, seatsOf } from './map.js?v=4';

const TAU = Math.PI * 2;
const C = {
  skin: [0xf2c9a1, 0xd9a47a, 0xa86f48, 0x7a4b2e, 0xf6d7b8], hair: [0x2b1d14, 0x5a3a22, 0xc9a25a, 0x111111, 0x8a4a2a, 0x9a9a9a],
  shirts: [0x3d7fd9, 0xd94f4f, 0xe0a030, 0x6b4fd0, 0x2fa89a, 0xe07ab0, 0x4f8a3a, 0xeeeeee, 0x30475e, 0xb5652e],
  pants: [0x2c3a55, 0x3a3a3a, 0x5b4a36, 0x1f2a44, 0x6a6a72],
};

export function createRenderer(canvas, { cfg, upgrades }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const sharp = Math.min(2, window.devicePixelRatio || 1);
  renderer.setPixelRatio(sharp);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.localClippingEnabled = true;   // the pour's liquid is clipped flat at its level
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x120c0b);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 140);
  const pov = createPov(cfg);

  scene.add(new THREE.HemisphereLight(0x8a6a58, 0x20140f, 0.55));
  const key = new THREE.SpotLight(0xffc48a, 90, 30, 0.95, 0.65, 1.1);
  key.castShadow = true; key.shadow.mapSize.set(sharp > 1 ? 2048 : 1024, sharp > 1 ? 2048 : 1024); key.shadow.bias = -0.0004; key.shadow.radius = 4;
  scene.add(key, key.target);

  /* ---------------------------------------------------------------- the room, rebuilt from the layout */
  let map = null, room = null, decor = null, roomKey = '', decorKey = '', seats = [];
  const shellKey = (L) => JSON.stringify([L.barExt, L.wide, L.patio, L.styles, L.name]) + JSON.stringify(L.menu || {});
  const itemsKey = (L) => JSON.stringify(L.items) + map.w + map.patio;
  function dispose(g) { if (!g) return; scene.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && !o.material.map) o.material.dispose(); }); }
  const known = new Set();
  let rising = null;
  function sync(L, time, settle) {
    const sk = shellKey(L);
    if (sk !== roomKey) {
      const first = !roomKey; roomKey = sk;
      map = buildMap(L);
      dispose(room && room.group);
      room = buildRoom(map, L, cfg); scene.add(room.group);
      key.position.set(W(map.w * 0.5 + 0.2), 8.5, Zof(6.5)); key.target.position.set(W(Math.min(4, map.w * 0.4)), 0, Zof(8));
      key.distance = 14 + map.w * 1.4;
      placeUpgrades();
      if (!first && !settle) dust(map.w / 2, 7, 3);
      resize();
      pov.setStation('lager', LOOK.bartop[L.styles.bartop] || LOOK.bartop.walnut);
      povDrink = null;
    }
    const ik = itemsKey(L);
    if (ik !== decorKey) {
      decorKey = ik;
      /* the newest piece rises in on its own, then joins the bake */
      let fresh = null;
      for (const it of L.items) if (!known.has(it.uid)) { if (roomKey && !settle && decor) fresh = it; known.add(it.uid); }
      dispose(decor); decor = buildDecor(map, L, cfg, fresh ? fresh.uid : -1); scene.add(decor);
      if (rising) { dispose(rising.g); rising = null; }
      if (fresh) {
        const piv = new THREE.Group(), g = buildPiece(map, fresh, cfg);
        const at = fresh.gx != null ? (() => { const c = cellsOf(cfg.items[fresh.id], fresh); return [c.cx, c.cy]; })() : fresh.wall === 'b' ? [fresh.at, 14] : [map.w, fresh.at];
        piv.position.set(W(at[0]), 0, Zof(at[1])); g.position.set(-W(at[0]), 0, -Zof(at[1])); piv.add(g); scene.add(piv);
        rising = { g: piv, t0: time, at, uid: fresh.uid, L };
        dust(at[0], at[1], 1.2);
      }
      seats = seatsOf(map, L, cfg.items);
    }
  }

  /* ---------------------------------------------------------------- the upgrades */
  const flat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.05 });
  const shiny = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.75 });
  const ups = {};
  for (const id of upgrades) ups[id] = { piv: new THREE.Group(), rise: -1, anim: null, built: false };
  for (const id in ups) { ups[id].piv.visible = false; scene.add(ups[id].piv); }
  function placeUpgrades() {
    for (const id in ups) {
      const u = ups[id];
      while (u.piv.children.length) { const c = u.piv.children[0]; u.piv.remove(c); c.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
      const g = new THREE.Group(), b = new Batch(), m = new Batch(), cn = map.counter, S = map.stations;
      let at;
      if (id === 'tap3') {
        const s = S.tap2;
        m.box(cn.x0 + 0.1, cn.x0 + 0.24, s.y - 0.08, s.y + 0.08, 1.1, 1.55, 0xc7ccd1);
        m.box(cn.x0 + 0.1, cn.x0 + 0.24, s.y - 0.08, S.tap1.y, 1.5, 1.6, 0xc7ccd1);
        b.box(cn.x0 + 0.02, cn.x0 + 0.12, s.y - 0.05, s.y + 0.05, 1.55, 1.85, new THREE.Color(cfg.drinks[s.drink].color).getHex());
        at = [cn.x0 + 0.2, s.y];
      } else if (id === 'jukebox') {
        const x = map.pads.jukebox.x, y = 13.65;
        b.box(x - 0.5, x + 0.5, y - 0.35, y + 0.35, 0, 1.3, 0x5a2a18, 0x7a3a22);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 0.05), new THREE.MeshBasicMaterial({ color: 0xff5ab0 }));
        strip.position.set(W(x), 0.85, Zof(y - 0.37)); g.add(strip);
        const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.7, 16, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0x7a3a22, roughness: 0.4 }));
        arch.rotation.x = Math.PI / 2; arch.rotation.y = Math.PI / 2; arch.position.set(W(x), 1.3, Zof(y)); g.add(arch);
        const L = new THREE.PointLight(0xff5ab0, 2.5, 4, 1.5); L.position.set(W(x), 1.2, Zof(y - 0.9)); g.add(L);
        const gl = glow(0xff5ab0, 1.6, 0.5); gl.position.set(W(x), 1.0, Zof(y - 0.45)); g.add(gl);
        u_anim(u, (t) => { const c = strip.material.color; c.setHSL((t * 0.12) % 1, 0.9, 0.6); L.color.copy(c); gl.material.color.copy(c); });
        at = [x, y];
      } else if (id === 'mixers') {
        /* a speed rail of bottles and a soda gun on its hose, at the mixing spot */
        const s = S.mix0;
        m.box(cn.x0 + 0.04, cn.x0 + 0.4, s.y - 0.45, s.y + 0.45, 0.85, 0.95, 0x6a7076);
        const cols = [0xc98a3a, 0xf2f2ec, 0x7a3a22, 0x2b4a7a, 0xe0b050];
        for (let i = 0; i < 5; i++) m.cyl(cn.x0 + 0.22, s.y - 0.36 + i * 0.18, 0.055, 0.95, 1.28, cols[i], 6);
        m.box(cn.x0 + 0.05, cn.x0 + 0.17, s.y + 0.42, s.y + 0.5, 1.05, 1.32, 0xc7ccd1);
        b.cyl(cn.x0 + 0.1, s.y + 0.46, 0.03, 0.4, 1.05, 0x151515, 6);
        at = [cn.x0 + 0.2, s.y];
      } else if (id === 'kitchen') {
        /* the pass: a lit window in the back wall over the north end of the lane, heat lamps, the bell */
        const y = 14.1, x0 = 0.3, x1 = 2.0;
        b.box(x0 - 0.1, x1 + 0.1, y - 0.08, y + 0.05, 1.0, 1.12, 0xa9b0b5);
        b.box(x0 - 0.1, x0, y - 0.08, y + 0.05, 1.12, 2.3, 0x3a2416); b.box(x1, x1 + 0.1, y - 0.08, y + 0.05, 1.12, 2.3, 0x3a2416);
        b.box(x0 - 0.1, x1 + 0.1, y - 0.08, y + 0.05, 2.3, 2.42, 0x3a2416);
        const win = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 1.18), new THREE.MeshBasicMaterial({ color: 0xffb066 }));
        win.position.set(W((x0 + x1) / 2), 1.71, Zof(y + 0.06)); g.add(win);
        for (const x of [0.75, 1.55]) { m.box(x - 0.15, x + 0.15, y - 0.25, y - 0.05, 2.12, 2.2, 0x8a1f1f); const hl = glow(0xff5a2a, 0.7, 0.6); hl.position.set(W(x), 2.0, Zof(y - 0.15)); g.add(hl); }
        m.cyl(1.9, y - 0.1, 0.06, 1.12, 1.2, 0xe0b050, 10);
        const L = new THREE.PointLight(0xff9a4a, 3, 4, 1.5); L.position.set(W(1.15), 1.7, Zof(13.4)); g.add(L);
        u_anim(u, (t) => { win.material.color.setHSL(0.07, 1, 0.62 + Math.sin(t * 9) * 0.02); });
        at = [1.15, 13.9];
      } else if (id === 'tv') {
        const x = map.pads.tv.x, y = 14.05;
        b.box(x - 0.95, x + 0.95, y - 0.12, y + 0.05, 1.9, 3.0, 0x111111);
        const tvCan = document.createElement('canvas'); tvCan.width = 128; tvCan.height = 72;
        const tg = tvCan.getContext('2d'), tvTex = new THREE.CanvasTexture(tvCan); tvTex.colorSpace = THREE.SRGBColorSpace;
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.98), new THREE.MeshBasicMaterial({ map: tvTex }));
        screen.position.set(W(x), 2.45, Zof(y - 0.13)); g.add(screen);
        const L = new THREE.PointLight(0x7ab8ff, 2.5, 6, 1.4); L.position.set(W(x), 2.2, Zof(y - 1.2)); g.add(L);
        let last = -1;
        u_anim(u, (t) => {
          const f = Math.floor(t * 8); if (f === last) return; last = f;
          tg.fillStyle = '#2f7d3a'; tg.fillRect(0, 0, 128, 72);
          tg.strokeStyle = 'rgba(255,255,255,.6)'; tg.lineWidth = 1;
          for (let i = 1; i < 6; i++) { tg.beginPath(); tg.moveTo(i * 21, 8); tg.lineTo(i * 21, 64); tg.stroke(); }
          for (let i = 0; i < 11; i++) { const a = t * 0.7 + i * 1.7; tg.fillStyle = i < 5 ? '#e8e8f0' : i < 10 ? '#d94f4f' : '#7a4a22'; tg.fillRect(64 + Math.sin(a) * (30 + i * 2) + Math.sin(t * 0.3) * 18, 36 + Math.cos(a * 1.3) * 18, i === 10 ? 3 : 4, i === 10 ? 2 : 6); }
          tg.fillStyle = 'rgba(0,0,0,.6)'; tg.fillRect(4, 4, 46, 10); tg.fillStyle = '#fff'; tg.font = 'bold 8px sans-serif'; tg.fillText('HOME 14 . 10 AWAY', 6, 12);
          tvTex.needsUpdate = true; L.intensity = 2.2 + Math.sin(t * 13) * 0.4;
        });
        at = [x, y - 0.5];
      }
      if (b.p.length) { const mm = b.mesh(flat); mm.castShadow = true; g.add(mm); }
      if (m.p.length) { const mm = m.mesh(shiny); mm.castShadow = true; g.add(mm); }
      u.piv.position.set(W(at[0]), 0, Zof(at[1])); g.position.set(-W(at[0]), 0, -Zof(at[1])); u.piv.add(g); u.at = at;
    }
  }
  function u_anim(u, f) { u.anim = f; }

  /* ---------------------------------------------------------------- pads (after hours) */
  const pads = {};
  for (const id of upgrades) {
    const u = cfg.economy.upgrades[id];
    const tex = canvasTex(256, 256, (g, w, h) => {
      g.strokeStyle = 'rgba(255,214,120,.95)'; g.lineWidth = 10; g.setLineDash([22, 14]);
      g.beginPath(); g.roundRect(10, 10, w - 20, h - 20, 36); g.stroke();
      g.fillStyle = 'rgba(30,18,10,.55)'; g.fill();
      g.fillStyle = '#ffe2a0'; g.font = '800 40px system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText(u.name.toUpperCase(), w / 2, 112);
      g.font = '900 56px system-ui, sans-serif'; g.fillText('$' + u.cost, w / 2, 182);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m);
    pads[id] = m;
  }

  /* ---------------------------------------------------------------- the placing ghost and the grid */
  let ghost = null, ghostKey = '';
  const gridMat = new THREE.LineBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.22 });
  let gridLines = null, gridKey = '';
  function showGrid(on) {
    const k = on ? JSON.stringify(map.grid) : '';
    if (k === gridKey) return; gridKey = k;
    if (gridLines) { scene.remove(gridLines); gridLines.geometry.dispose(); gridLines = null; }
    if (!on) return;
    const pts = [];
    for (const g of map.grid) {
      for (let x = g.gx0; x <= g.gx1; x++) pts.push(W(x), 0.02, Zof(g.gy0), W(x), 0.02, Zof(g.gy1));
      for (let y = g.gy0; y <= g.gy1; y++) pts.push(W(g.gx0), 0.02, Zof(y), W(g.gx1), 0.02, Zof(y));
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    gridLines = new THREE.LineSegments(geo, gridMat); scene.add(gridLines);
  }
  function setGhost(it, ok) {
    const k = it ? JSON.stringify(it) + ok : '';
    if (k === ghostKey) return; ghostKey = k;
    if (ghost) { dispose(ghost); ghost = null; }
    if (!it) return;
    ghost = buildPiece(map, it, cfg, ok ? 0x5fd38a : 0xff5a5a); scene.add(ghost);
  }

  /* ---------------------------------------------------------------- dust */
  const dustTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 30, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,240,220,.95)'); r.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const puffs = [];
  for (let i = 0; i < 36; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, color: 0xd8c4a8, transparent: true, depthWrite: false, opacity: 0 })); m.visible = false; scene.add(m); puffs.push({ m, t0: -1 }); }
  let clock = 0;
  /* the brawl: a cartoon cloud of dust with stars spinning round it */
  const brawl = new THREE.Group(); brawl.visible = false; scene.add(brawl);
  const starTex = canvasTex(64, 64, (g) => { g.fillStyle = '#ffe25a'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 28, a = i / 10 * Math.PI * 2 - Math.PI / 2; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.closePath(); g.fill(); g.strokeStyle = '#8a5a00'; g.lineWidth = 3; g.stroke(); });
  for (let i = 0; i < 6; i++) brawl.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, color: 0xfff4e0, transparent: true, opacity: 1, depthWrite: false, toneMapped: false })));
  for (let i = 0; i < 3; i++) { const st = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false })); st.scale.set(0.5, 0.5, 1); brawl.add(st); }
  function dust(x, y, r) {
    let k = 0;
    for (const p of puffs) {
      if (p.t0 >= 0) continue;
      const a = k / 12 * TAU; k++;
      p.t0 = clock; p.x = W(x) + Math.cos(a) * r * 0.3; p.z = Zof(y) + Math.sin(a) * r * 0.3; p.vx = Math.cos(a) * r * 1.2; p.vz = Math.sin(a) * r * 1.2; p.m.visible = true;
      if (k >= 12) break;
    }
  }

  /* ---------------------------------------------------------------- people, instanced */
  const MAXF = 64;
  const box = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, -h / 2, 0); return g; };
  const eyesGeo = (() => { const a = new THREE.BoxGeometry(0.05, 0.08, 0.05); a.translate(-0.09, 0, 0); const b = new THREE.BoxGeometry(0.05, 0.08, 0.05); b.translate(0.09, 0, 0); const g = new THREE.BufferGeometry(); const pa = a.attributes.position.array, pb = b.attributes.position.array, na = a.attributes.normal.array, nb = b.attributes.normal.array; g.setAttribute('position', new THREE.Float32BufferAttribute([...pa, ...pb], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([...na, ...nb], 3)); g.setIndex([...a.index.array, ...Array.from(b.index.array, i => i + pa.length / 3)]); return g; })();
  const part = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = true; m.count = 0; m.frustumCulled = false; scene.add(m); return m; };
  const P_ = {
    torso: part(box(0.52, 0.58, 0.32), new THREE.MeshStandardMaterial({ roughness: 0.8 }), MAXF),
    arm: part(box(0.15, 0.48, 0.16), new THREE.MeshStandardMaterial({ roughness: 0.8 }), MAXF * 2),
    leg: part(box(0.19, 0.5, 0.2), new THREE.MeshStandardMaterial({ roughness: 0.85 }), MAXF * 2),
    head: part(new THREE.SphereGeometry(0.27, 14, 10), new THREE.MeshStandardMaterial({ roughness: 0.6 }), MAXF),
    hair: part(new THREE.SphereGeometry(0.285, 14, 7, 0, TAU, 0, Math.PI * 0.52), new THREE.MeshStandardMaterial({ roughness: 0.9 }), MAXF),
    eyes: part(eyesGeo, new THREE.MeshBasicMaterial({ color: 0x1a1010 }), MAXF),
    apron: part(box(0.44, 0.5, 0.04), new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.9 }), 4),
    glass: part(new THREE.CylinderGeometry(0.05, 0.04, 0.16, 8), new THREE.MeshStandardMaterial({ roughness: 0.2, transparent: true, opacity: 0.88 }), MAXF + 80),
    tray: part(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 14), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.6, roughness: 0.4 }), 4),
  };
  /* a reusable skeleton: posed per figure, its parts' world matrices copied into the instances */
  const R = new THREE.Object3D(), H = new THREE.Object3D(), Bd = new THREE.Object3D();
  R.add(H); H.add(Bd);
  const N = { torso: new THREE.Object3D(), head: new THREE.Object3D(), hair: new THREE.Object3D(), eyes: new THREE.Object3D(), legL: new THREE.Object3D(), legR: new THREE.Object3D(), armL: new THREE.Object3D(), armR: new THREE.Object3D(), apron: new THREE.Object3D(), hand: new THREE.Object3D() };
  N.torso.position.y = 0.56; N.head.position.y = 0.86; N.hair.position.y = 0.9; N.eyes.position.set(0, 0.88, 0.235); N.apron.position.set(0, 0.12, 0.17);
  N.legL.position.set(-0.11, 0.02, 0); N.legR.position.set(0.11, 0.02, 0); N.armL.position.set(-0.345, 0.55, 0); N.armR.position.set(0.345, 0.55, 0);
  N.hand.position.set(0, -0.5, 0.1); N.armR.add(N.hand);
  Bd.add(N.torso, N.head, N.hair, N.eyes, N.armL, N.armR, N.apron); H.add(N.legL, N.legR);
  const col = new THREE.Color(), DRINK_COL = {}; for (const k in cfg.drinks) DRINK_COL[k] = new THREE.Color(cfg.drinks[k].color);
  const smooth = new Map();   // per figure: displayed position and yaw
  let nf = 0, ng = 0, na = 0, nt = 0;
  const tmpV = new THREE.Vector3();
  function putFigure(key, x, y, yaw, mode, t, sway, look, opts) {
    if (nf >= MAXF) return;
    let s = smooth.get(key);
    if (!s) { s = { x, y, yaw, used: 0 }; smooth.set(key, s); }
    const k = Math.min(1, frameDt * 14);
    s.x += (x - s.x) * k; s.y += (y - s.y) * k;
    let dy = yaw - s.yaw; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU; s.yaw += dy * Math.min(1, frameDt * 10);
    s.used = frameNo;
    R.position.set(W(s.x), opts.lift || 0, Zof(s.y)); R.rotation.set(0, s.yaw, 0);
    const sn = Math.sin(t * 9);
    H.position.y = 0.92; Bd.rotation.set(0, 0, 0);
    for (const n of ['legL', 'legR', 'armL', 'armR', 'head', 'hair', 'eyes']) N[n].rotation.set(0, 0, 0);
    if (mode === 'walk') { N.legL.rotation.x = sn * 0.6; N.legR.rotation.x = -sn * 0.6; N.armL.rotation.x = -sn * 0.45; N.armR.rotation.x = sn * 0.45; H.position.y = 0.92 + Math.abs(sn) * 0.03; }
    else if (mode === 'sit') { H.position.y = 0.86; N.legL.rotation.x = -1.35; N.legR.rotation.x = -1.35; N.armL.rotation.x = -0.9; N.armR.rotation.x = -0.9; }
    else if (mode === 'head-down') { H.position.y = 0.86; N.legL.rotation.x = -1.35; N.legR.rotation.x = -1.35; Bd.rotation.x = 0.75; N.armL.rotation.x = -1.6; N.armR.rotation.x = -1.6; }
    else if (mode === 'pour') { N.armR.rotation.x = -1.3; N.armL.rotation.x = -0.6; }
    else if (mode === 'carry') { N.armR.rotation.x = -1.1; if (opts.tray > 1) N.armL.rotation.x = -1.1; }
    else if (mode === 'cheer') { H.position.y = 0.86; N.legL.rotation.x = -1.35; N.legR.rotation.x = -1.35; N.armR.rotation.x = -2.6; N.armL.rotation.x = -0.9; }
    if (sway) { Bd.rotation.z = Math.sin(t * 2.1 + look) * sway; N.head.rotation.z = N.hair.rotation.z = N.eyes.rotation.z = Math.sin(t * 1.7 + look) * sway * 1.5; }
    R.updateMatrixWorld(true);
    const pick = (arr, sh) => arr[((look >>> sh) & 0xffff) % arr.length];
    const shirt = opts.shirt != null ? opts.shirt : pick(C.shirts, 0), pants = opts.pants != null ? opts.pants : pick(C.pants, 3);
    const i = nf++;
    P_.torso.setMatrixAt(i, N.torso.matrixWorld); P_.torso.setColorAt(i, col.setHex(shirt));
    P_.head.setMatrixAt(i, N.head.matrixWorld); P_.head.setColorAt(i, col.setHex(pick(C.skin, 6)));
    N.hair.scale.set(1, (look >>> 12) & 1 ? 1.25 : 1, 1); N.hair.updateMatrixWorld();
    P_.hair.setMatrixAt(i, N.hair.matrixWorld); P_.hair.setColorAt(i, col.setHex(pick(C.hair, 9)));
    P_.eyes.setMatrixAt(i, N.eyes.matrixWorld);
    P_.arm.setMatrixAt(2 * i, N.armL.matrixWorld); P_.arm.setMatrixAt(2 * i + 1, N.armR.matrixWorld); P_.arm.setColorAt(2 * i, col.setHex(shirt)); P_.arm.setColorAt(2 * i + 1, col);
    P_.leg.setMatrixAt(2 * i, N.legL.matrixWorld); P_.leg.setMatrixAt(2 * i + 1, N.legR.matrixWorld); P_.leg.setColorAt(2 * i, col.setHex(pants)); P_.leg.setColorAt(2 * i + 1, col);
    if (opts.apron && na < 4) P_.apron.setMatrixAt(na++, N.apron.matrixWorld);
    /* what is in hand: one glass, or a tray of them */
    if (opts.carry && opts.carry.length) {
      N.hand.getWorldPosition(tmpV);
      if (opts.carry.length === 1 && !opts.trayAlways) { putGlass(tmpV.x, tmpV.y + 0.02, tmpV.z, opts.carry[0], opts.fill); }
      else {
        if (nt < 4) { const m = new THREE.Matrix4().makeTranslation(tmpV.x, tmpV.y, tmpV.z); P_.tray.setMatrixAt(nt++, m); }
        opts.carry.forEach((d, k) => putGlass(tmpV.x + (k - (opts.carry.length - 1) / 2) * 0.13, tmpV.y + 0.09, tmpV.z, d, 1));
      }
    }
  }
  const gm = new THREE.Matrix4(), gs = new THREE.Vector3(), gq = new THREE.Quaternion(), gp = new THREE.Vector3();
  const GREEN = new THREE.Color(0x4fc23a); let green = false;
  function putGlass(x, y, z, d, fill) {
    if (ng >= P_.glass.instanceMatrix.count) return;
    gp.set(x, y, z); gs.set(1, Math.max(0.15, Math.min(1, fill == null ? 1 : fill)), 1);
    gm.compose(gp, gq, gs); P_.glass.setMatrixAt(ng, gm); P_.glass.setColorAt(ng, green && cfg.drinks[d] && cfg.drinks[d].kind === 'beer' ? GREEN : DRINK_COL[d] || DRINK_COL.lager); ng++;
  }

  /* ---------------------------------------------------------------- framing */
  const target = new THREE.Vector3(), PITCH = 47 * Math.PI / 180;
  let D = 30, halfView = 4.15, follow = false, focusX = 3.75, pan = 0, roomMinX = -0.2, roomMaxX = 8.2;
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tv = Math.tan(camera.fov * Math.PI / 360), th = tv * camera.aspect;
    if (!map) return;
    roomMinX = -0.3; roomMaxX = (map.patio ? map.patioBox.x1 + 0.6 : map.w + 0.3);
    const roomHalf = (roomMaxX - roomMinX) / 2;
    /* a phone held upright shows 8 metres across and follows; a wide screen shows the room up to 14 metres */
    const maxHalf = camera.aspect < 0.8 ? 4.15 : 7.2;
    halfView = Math.min(roomHalf, maxHalf);
    const dW = halfView / th, dH = (14 * Math.sin(PITCH) + 3.4 * Math.cos(PITCH)) / 2 / tv * 1.18;
    D = Math.max(dW, dH);
    follow = roomHalf > halfView + 0.05;
    if (!follow) focusX = (roomMinX + roomMaxX) / 2;
    pov.resize(camera.aspect);
    camera.updateProjectionMatrix();
  }
  function frameCam(dt, px) {
    if (follow) {
      const want = px + pan, lo = roomMinX + halfView * 0.92, hi = roomMaxX - halfView * 0.92;
      focusX += (Math.max(lo, Math.min(hi, want)) - focusX) * Math.min(1, dt * 5);
    } else focusX = (roomMinX + roomMaxX) / 2 - (camera.aspect < 0.8 ? 0.25 : 0);
    target.set(W(focusX), 0.6, Zof(7.0));
    camera.position.set(target.x, target.y + Math.sin(PITCH) * D, target.z + Math.cos(PITCH) * D);
    camera.lookAt(target);
  }

  const v = new THREE.Vector3(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2();
  function project(x, y, h, out) {
    v.set(W(x), h, Zof(y)).project(camera);
    out.x = (v.x + 1) / 2 * canvas.clientWidth; out.y = (1 - v.y) / 2 * canvas.clientHeight; out.on = v.z < 1 && v.x > -1.05 && v.x < 1.05;
    return out;
  }
  function unproject(sx, sy) {
    ndc.set(sx / canvas.clientWidth * 2 - 1, -(sy / canvas.clientHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.ray.intersectPlane(plane, v);
    return hit ? { x: hit.x + 4, y: 7 - hit.z } : null;
  }

  /* ---------------------------------------------------------------- a frame */
  const STAGE_SWAY = { fresh: 0, chatty: 0.03, loud: 0.07, sloppy: 0.14, done: 0.05 };
  let lastT = 0, frameDt = 0.016, frameNo = 0;
  let povGreen = false, povBlend = 0, povDrink = null, povHold = 0, lastPourTick = -1, povEndFill = null, povAt = 'tap0';
  const stageOf = (b) => b >= cfg.buzz.done ? 'done' : b >= cfg.buzz.sloppy ? 'sloppy' : b >= cfg.buzz.loud ? 'loud' : b >= cfg.buzz.chatty ? 'chatty' : 'fresh';
  function facing(face) { return { e: Math.PI / 2, w: -Math.PI / 2, n: Math.PI, s: 0 }[face] || 0; }

  function draw(S, ctx, time, ui) {
    frameDt = Math.min(0.1, time - lastT || 0.016); lastT = time; clock = time; frameNo++;
    sync(S.layout, time, ui && ui.settle);
    const P = S.player;
    nf = 0; ng = 0; na = 0; nt = 0;
    /* the bartender */
    /* THE FIGHT: a cartoon dust cloud where the two of them are, until it is over */
    const fq = S.fight ? S.patrons.find(o => o.id === S.fight.id) : null;
    brawl.visible = !!fq;
    if (fq) {
      brawl.position.set(W((fq.x + P.x) / 2), 1.3, Zof((fq.y + P.y) / 2));
      brawl.children.forEach((c, i) => {
        if (i < 6) { const a = time * 5 + i * 1.05; c.position.set(Math.cos(a) * 0.6, Math.sin(a * 1.3) * 0.35, Math.sin(a) * 0.4); const k = 2.3 + Math.sin(time * 9 + i) * 0.35; c.scale.set(k, k, 1); }
        else { const a = -time * 4 + i * 2.1; c.position.set(Math.cos(a) * 0.8, 0.55 + Math.sin(time * 7 + i) * 0.15, Math.sin(a) * 0.4); c.material.rotation = time * 3 + i; }
      });
    }
    const pmode = P.stun > 0 ? 'head-down' : P.walking ? 'walk' : P.at ? 'pour' : P.tray.length ? 'carry' : 'stand';
    let pyaw = Math.PI / 2;
    if (P.walking && P.path.length) { const [tx, ty] = P.path[0]; pyaw = Math.abs(tx - P.x) + Math.abs(ty - P.y) > 0.02 ? Math.atan2(tx - P.x, P.y - ty) : (smooth.get('me') || { yaw: pyaw }).yaw; }
    if (S.phase === 'after' && !P.walking) pyaw = 0;
    const carry = P.pouring ? [ctx.map.stations[P.at].drink] : P.tray.map(c => c.d);
    putFigure('me', P.x, P.y, pyaw, pmode, time, 0, 4242, { shirt: 0xf3efe6, pants: 0x22252b, apron: true, carry, fill: P.pouring ? P.fill : 1, trayAlways: !P.pouring });
    /* the server, in a red polo */
    for (const V of (S.phase !== 'after' && S.phase !== 'closed' ? S.staff || [] : [])) {
      let vy = Math.PI / 2;
      if (V.path.length) { const [tx, ty] = V.path[0]; vy = Math.atan2(tx - V.x, V.y - ty); }
      /* the server in a red polo, the bartender in a blue one */
      const bt = V.role === 'bartender', sec = V.role === 'security';
      putFigure(V.role, V.x, V.y, sec && !V.path.length ? 0 : vy, V.walking ? 'walk' : V.pour ? 'pour' : V.tray.length ? 'carry' : 'stand', time, 0, bt ? 9002 : sec ? 9003 : 9001, { shirt: bt ? 0x24508f : sec ? 0x111111 : 0xb8262b, pants: 0x1c1c1c, apron: !sec, carry: V.tray.map(c => c.d), trayAlways: !bt });
    }
    /* the patrons */
    const seatList = ctx.seats;
    for (const p of S.patrons) {
      const stage = stageOf(p.buzz);
      const seat = p.seat >= 0 ? seatList[p.seat] : null;
      const seated = seat && p.state !== 'in';
      let mode = 'stand', yaw = 0, x = p.x, y = p.y, lift = 0;
      if (seated) {
        yaw = facing(seat.face);
        if (seat.stand) mode = 'stand';
        else { mode = stage === 'done' ? 'head-down' : stage === 'loud' && Math.sin(time * 3 + p.id) > 0.6 ? 'cheer' : 'sit'; lift = seatHeight(seat.kind) - 0.82; }
        if (seat.kind === 'stool') x = p.x + 0.05;
      } else if (p.path.length) { const [tx, ty] = p.path[0]; yaw = Math.atan2(tx - p.x, p.y - ty); mode = 'walk'; }
      putFigure('p' + p.id, x, y, yaw, mode, time + p.id, STAGE_SWAY[stage] + (mode === 'walk' && stage === 'sloppy' ? 0.1 : 0), p.look, { lift, shirt: p.kind === 'fans' ? ((p.look >>> 4) & 1 ? 0x1f4a8a : 0xc0262b) : p.bride ? 0xffffff : p.kind === 'bach' ? 0xff7ab0 : p.kind === 'date' ? ((p.look >>> 4) & 1 ? 0x6a1f3d : 0x1c2a44) : undefined });
      if (seated && p.state === 'drink') { const [dx, dy, dh] = drinkSpot(seat); putGlass(W(dx), dh, Zof(dy), p.lastDrink || 'lager', Math.max(0.2, Math.min(1, p.t / 12))); }
    }
    /* the morning's visitor, walking in to see you */
    const vz = ui && ui.visitor;
    if (vz) putFigure('visitor', vz.x, vz.y, vz.yaw, vz.mode, time, 0, vz.look, { shirt: vz.shirt, pants: vz.pants });
    for (const [k, s] of smooth) if (s.used !== frameNo) smooth.delete(k);
    for (const m of Object.values(P_)) { m.count = m === P_.arm || m === P_.leg ? nf * 2 : m === P_.apron ? na : m === P_.glass ? ng : m === P_.tray ? nt : nf; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }

    /* the room's moving light */
    const open = S.phase === 'service' || S.phase === 'last';
    const o = open ? 0.95 + Math.sin(time * 40) * 0.03 : 0.12;
    room.openSign.material.opacity += (o - room.openSign.material.opacity) * Math.min(1, frameDt * 6); room.openGlow.material.opacity = (room.openSign.material.opacity - 0.12) * 0.6;
    room.neon.material.opacity = 0.92 + (Math.sin(time * 31) > 0.97 ? -0.4 : 0);
    if (room.rainbow) room.neonLight.color.setHSL((time * 0.1) % 1, 0.9, 0.6);
    for (const w of room.wins) { const ph = (time * 0.13 + w.y * 0.17) % 1; w.sweep.material.opacity = ph < 0.12 ? Math.sin(ph / 0.12 * Math.PI) * 0.7 : 0; w.sweep.position.z = Zof(w.y) + (ph / 0.12 - 0.5) * 2; }
    room.pendants.forEach((L, i) => { L.intensity = 7 + Math.sin(time * 1.3 + i) * 0.25; });
    if (decor) decor.children.forEach(c => { if (c.userData.flicker) c.material.opacity = 0.55 + Math.sin(time * 17) * 0.1 + Math.sin(time * 7) * 0.08; if (c.userData.spin) c.material.color.setHSL((time * 0.3) % 1, 0.6, 0.8); });
    /* upgrades: shown when built; a new one rises with a little overshoot and a ring of dust */
    for (const id in ups) {
      const u = ups[id], built = !!S.built[id];
      if (built && !u.piv.visible) {
        u.piv.visible = true;
        if (ui && ui.settle) u.piv.scale.set(1, 1, 1); else { u.rise = time; dust(u.at[0], u.at[1], 1.4); }
      }
      if (!built) { u.piv.visible = false; continue; }
      if (u.rise >= 0) { const t = (time - u.rise) / 0.8, e = t >= 1 ? 1 : 1 - Math.pow(1 - t, 3) + Math.sin(t * Math.PI) * 0.12; u.piv.scale.set(1, Math.max(0.01, e), 1); if (t >= 1) u.rise = -1; }
      if (u.anim) u.anim(time);
    }
    if (rising) {
      const t = (time - rising.t0) / 0.8, e = t >= 1 ? 1 : 1 - Math.pow(1 - t, 3) + Math.sin(t * Math.PI) * 0.12;
      rising.g.scale.set(1, Math.max(0.01, e), 1);
      if (t >= 1.05) { dispose(rising.g); dispose(decor); decor = buildDecor(map, S.layout, cfg, -1); scene.add(decor); rising = null; }
    }
    for (const id in pads) { const pd = map.pads[id]; pads[id].position.set(W(pd.x), 0.02, Zof(pd.y)); pads[id].visible = S.phase === 'after' && !S.built[id] && !(ui && ui.decorating) && !(ui && ui.locked && ui.locked.includes(id)); if (pads[id].visible) pads[id].material.opacity = 0.75 + Math.sin(time * 3) * 0.2; }
    showGrid(!!(ui && ui.decorating && ui.grid));
    setGhost(ui && ui.ghost ? ui.ghost.it : null, ui && ui.ghost ? ui.ghost.ok : false);
    for (const p of puffs) {
      if (p.t0 < 0) continue;
      const t = (time - p.t0) / 0.9;
      if (t >= 1) { p.t0 = -1; p.m.visible = false; continue; }
      p.m.position.set(p.x + p.vx * t, 0.15 + t * 0.5, p.z + p.vz * t);
      const s = 0.4 + t * 0.9; p.m.scale.set(s, s, 1); p.m.material.opacity = (1 - t) * 0.8;
    }

    /* THE POUR, up close. Swoop in when the bartender is at a tap or the rail; hold on the
       finished drink a moment after letting go; swoop back out. */
    const atPour = !!P.at && !!ctx.map.stations[P.at].drink && ctx.map.stations[P.at].drink !== 'water';
    if (atPour) povAt = P.at;
    green = !!S.green;
    if (atPour && (ctx.map.stations[P.at].drink !== povDrink || green !== povGreen)) { povDrink = ctx.map.stations[P.at].drink; povGreen = green; pov.setStation(povDrink, null, green); }
    if (P.lastPour && P.lastPour.tick !== lastPourTick) { lastPourTick = P.lastPour.tick; if (povBlend > 0.3) { povHold = time + 0.75; povEndFill = P.lastPour.f; } }
    const wantPov = atPour || time < povHold;
    povBlend = Math.max(0, Math.min(1, povBlend + (wantPov ? 1 : -1) * frameDt / 0.35));
    frameCam(frameDt, P.x);
    if (povBlend >= 0.5) {
      const pd = cfg.drinks[povDrink] || cfg.drinks.lager;
      /* after a pour: the full glass shows for a moment, then slides onto the tray */
      const showing = time < povHold - 0.45, trayNow = P.tray.map(c => c.d);
      pov.update({ fill: P.fill, pouring: P.pouring, t: time, endFill: showing ? povEndFill : null, stage: P.stage || 0, f0: P.f0 || 0,
        rate: 1 / (pd.kind === 'mixed' && !P.stage ? pd.liquorS : pd.fillS), tray: showing ? trayNow.slice(0, -1) : trayNow });
      renderer.render(pov.scene, pov.camera);
    } else {
      if (povBlend > 0) {
        /* the swoop: the camera drops toward the station */
        const st = ctx.map.stations[povAt], k = povBlend * 2, e = k * k;
        const to = new THREE.Vector3(W(st.x + 0.4), 2.2, Zof(st.y - 1.2));
        camera.position.lerp(to, e); camera.lookAt(target.clone().lerp(new THREE.Vector3(W(st.x + 0.9), 1.1, Zof(st.y)), e));
      }
      renderer.render(scene, camera);
    }
  }
  return {
    draw, resize, project, unproject, dust,
    info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles }),
    pov: () => povBlend,
    pan(dxPixels) { const worldPerPx = (halfView * 2) / (canvas.clientWidth || 1); pan = Math.max(-12, Math.min(12, pan - dxPixels * worldPerPx)); },
    recenter() { pan *= 0.9; },
    following: () => follow,
    map: () => map,
  };
}
