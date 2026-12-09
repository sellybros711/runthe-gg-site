/* Run The Pub: the street outside.
 *
 * The owner, 2026-12-09: "I also want the bar to be sitting on an actual street with people walking and cars driving
 * by and other establishments around you that you can pan and see around your bar. It doesn't need to be very
 * expansive ... And the world around the bar can change with the seasons." Then: "let's make sure the focus is on the
 * bar and the scenery doesn't take up too much."
 *
 * So it is a thin ring of scenery: a sidewalk and a road along the front, a side street past the east wall, two shops
 * next door, flats behind, a strip of park across the road. Nothing here is part of the game's rules: no state, no
 * command, nothing the sim reads. It is painted flat in night colours (no lights of its own) and costs a handful of
 * draw calls. The season follows the night number and only changes how it is dressed.
 */
import * as THREE from '/assets/vendor/three-0.180.0/three.module.min.js';
import { W, Zof, K, Batch, canvasTex, glowTex } from './room.js?v=21';

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
/* a season lasts as long as one of the game's own seasons (`config.js` `season.nights`); a new pub opens in spring */
export const seasonOf = (cfg, night) => SEASONS[Math.floor((Math.max(1, night || 1) - 1) / cfg.season.nights) % 4];

const DRESS = {
  spring: { leaf: [0x9c6f86, 0x8a5c76, 0xab8296], grass: 0x1e3a25, walk: 0x5b5651, road: 0x1d1e23, roof: 0x26262b, bits: 0xa98496 },
  summer: { leaf: [0x2c6636, 0x24562c, 0x39733f], grass: 0x1c3d24, walk: 0x5b5651, road: 0x1d1e23, roof: 0x26262b, bits: 0 },
  autumn: { leaf: [0x9a5d20, 0x823d18, 0xa9772c], grass: 0x453f22, walk: 0x5b5651, road: 0x1d1e23, roof: 0x26262b, bits: 0x8f5720 },
  winter: { leaf: [0x9aa4b0, 0x8892a0, 0xaab3be], grass: 0x6f7a88, walk: 0x626a75, road: 0x24262c, roof: 0x7d8794, bits: 0 },
};
const rnd = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* a shop front, painted: lit windows above, a big lit window and a door below, an awning and a name board */
const front = (name, wall, awn, lit, floors) => canvasTex(512, 384, (g, w, h) => {
  g.fillStyle = wall; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 2);
  const top = floors > 1 ? 150 : 60;
  if (floors > 1) for (let k = 0; k < 4; k++) { g.fillStyle = k % 3 ? '#f1c06a' : '#262a33'; g.fillRect(44 + k * 114, 30, 76, 84); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(44 + k * 114 + 36, 30, 4, 84); }
  g.fillStyle = '#17120f'; g.fillRect(70, top - 8, 372, 44); g.font = '900 30px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffe6a8'; g.fillText(name, w / 2, top + 15);
  g.fillStyle = awn; g.fillRect(16, top + 40, w - 32, 40); g.fillStyle = 'rgba(255,255,255,.7)'; for (let x = 16; x < w - 60; x += 56) g.fillRect(x, top + 40, 28, 40);
  g.fillStyle = lit; g.fillRect(36, top + 92, 300, h - top - 110); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(36, top + 92, 300, 10);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(184, top + 92, 4, h - top - 110);
  g.fillStyle = '#3a2416'; g.fillRect(382, top + 86, 92, h - top - 86); g.fillStyle = lit; g.fillRect(394, top + 100, 68, 70);
});
/* a block of flats: rows of windows, some lit */
const flats = (wall, seed) => canvasTex(256, 256, (g, w, h) => {
  const r = rnd(seed);
  g.fillStyle = wall; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 2);
  for (let row = 0; row < 3; row++) for (let k = 0; k < 5; k++) { g.fillStyle = r() < 0.3 ? '#c99a52' : '#1f222c'; g.fillRect(18 + k * 48, 26 + row * 78, 28, 46); }
});

export function buildStreet(map, season, east) {
  const D = DRESS[season] || DRESS.summer, snow = season === 'winter';
  const group = new THREE.Group();
  const flat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const B = new Batch();
  const X0 = -15, X1 = east + 9, door = map.door[0];
  const WALK = D.walk, ROAD = D.road, LINE = snow ? 0x6f7882 : 0xa8964e, KERB = snow ? 0x7d8794 : 0x6b665f;

  /* ---- the ground ---- */
  B.box(X0, X1, -17, 23, -0.3, -0.1, ROAD);                                  // asphalt under everything
  B.box(X0, X1, -2.7, -0.22, -0.3, -0.03, WALK);                      // your sidewalk
  B.box(X0, X1, -2.82, -2.7, -0.3, -0.01, KERB);
  B.box(east + 0.05, east + 2.4, -0.22, 23, -0.3, -0.03, WALK);               // round the corner, up the side street
  B.box(east + 2.4, X1, -0.22, 23, -0.3, -0.04, D.grass);                     // a strip of green past it: quiet, so the eye stays on the pub
  B.box(X0, X1, -11, -8.9, -0.3, -0.03, WALK);                        // the far sidewalk
  B.box(X0, X1, -17, -11, -0.3, -0.04, D.grass);                      // a strip of park
  for (let x = X0 + 0.5; x < X1; x += 3) B.box(x, x + 1.4, -5.9, -5.75, -0.3, -0.08, LINE);
  for (let k = 0; k < 5; k++) B.box(door - 1.9 + k * 0.85, door - 1.45 + k * 0.85, -8.7, -3.0, -0.3, -0.08, snow ? 0x7d8794 : 0xaaa9a2);   // the crossing to your door
  B.box(X0, -0.3, -0.22, 23, -0.3, -0.06, 0x17171b);                          // the lots next door and behind
  B.box(-0.3, east + 0.05, 14.35, 23, -0.3, -0.06, 0x17171b);

  /* ---- the neighbours: walls and roofs here, their painted fronts below ---- */
  const fronts = [];
  const building = (x0, x1, y0, y1, h, wall, tex) => {
    B.box(x0, x1, y0, y1, 0, h, wall, D.roof);
    B.box(x0 - 0.12, x1 + 0.12, y0 - 0.12, y1 + 0.12, h, h + 0.22, snow ? 0x9aa4b0 : 0x3a3a40);
    const m = new THREE.Mesh(new THREE.PlaneGeometry((x1 - x0) / K, h), new THREE.MeshBasicMaterial({ map: tex, color: 0xb8b0a8 }));
    m.position.set(W((x0 + x1) / 2), h / 2, Zof(y0) + 0.04); group.add(m); fronts.push(m);
  };
  building(-7.0, -0.45, -0.2, 7, 3.9, 0x54281f, front('SLICE HOUSE', '#7a3b2e', '#b3261e', '#f6c56a', 1));
  building(-13.6, -7.2, -0.2, 7.5, 5.4, 0x77695a, front('PAGE TURNER BOOKS', '#b9a58a', '#2f5d62', '#f2d79a', 2));
  const mid = Math.round(east * 0.55);
  building(-0.3, mid, 14.5, 19, 4.6, 0x3f3531, flats('#463a36', 11));
  building(mid + 0.2, east, 14.5, 18.5, 3.8, 0x483d37, flats('#4f433d', 29));

  /* ---- street furniture: lamp posts, a parked cab, a bench, a bin ---- */
  const lamps = [[-10.5, -2.35], [-3.2, -2.35], [-7, -9.3], [3.5, -9.3], [east + 3, -9.3]];   // none in front of the room: nothing tall stands between you and the bar
  for (const [x, y] of lamps) { B.cyl(x, y, 0.06, 0, 3.3, 0x15161a, 6); B.box(x - 0.22, x + 0.22, y - 0.1, y + 0.1, 3.3, 3.42, 0x15161a); B.box(x - 0.16, x + 0.16, y - 0.07, y + 0.07, 3.22, 3.3, 0xffe2a6); }
  const cab = [Math.min(door + 3.4, east - 0.4), -3.75];
  B.box(cab[0] - 2, cab[0] + 2, cab[1] - 0.82, cab[1] + 0.82, 0.28, 0.82, 0xa9841c);
  B.box(cab[0] - 1.1, cab[0] + 0.9, cab[1] - 0.72, cab[1] + 0.72, 0.82, 1.32, 0x151a24, snow ? 0x9aa4b0 : 0xa9841c);
  B.box(cab[0] - 0.25, cab[0] + 0.25, cab[1] - 0.12, cab[1] + 0.12, 1.32, 1.46, 0xfff2c0);
  for (const dx of [-1.25, 1.25]) for (const dy of [-0.82, 0.82]) B.cyl(cab[0] + dx, cab[1] + dy * 0.92, 0.3, 0, 0.6, 0x0c0c0e, 8);
  B.box(-5.6, -3.9, -1.0, -0.6, 0.38, 0.46, 0x5a3b22); B.box(-5.6, -3.9, -0.66, -0.6, 0.46, 0.85, 0x5a3b22);   // a bench outside the pizza place
  for (const x of [-5.5, -4.0]) B.box(x, x + 0.08, -1.0, -0.6, 0, 0.38, 0x1c1c1c);
  B.cyl(-8.2, -2.2, 0.24, 0, 0.8, 0x2f4a3a, 8);

  /* ---- what the season leaves on the ground ---- */
  if (D.bits) { const r = rnd(season.length * 97); for (let i = 0; i < 90; i++) { const x = X0 + r() * (east + 2 - X0), y = r() < 0.7 ? -2.6 + r() * 2.3 : -11 + r() * 2; B.box(x, x + 0.12, y, y + 0.09, -0.3, -0.015, D.bits); } }
  if (snow) { const r = rnd(41); for (let i = 0; i < 26; i++) { const x = X0 + r() * (east + 2 - X0), y = -2.75 - r() * 0.5, s = 0.3 + r() * 0.5; B.box(x, x + s * 1.6, y, y + s, -0.3, 0.06 + r() * 0.1, 0x9aa4b0); } }
  const ground = B.mesh(flat); group.add(ground);

  /* ---- trees: instanced trunks and blobs of leaves, dressed for the season ---- */
  const spots = [[-12.2, -2.1, 1], [-5.0, -2.1, 1], [east + 6, 3, 1.1], [east + 7, 9.5, 1.3], [east + 5.6, 15, 1.2]];
  { const r = rnd(7); for (let x = X0 + 1; x < X1; x += 2.6 + r() * 1.6) spots.push([x, -12.2 - r() * 3.6, 1.2 + r() * 0.6]); }
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.14, 1, 6), new THREE.MeshBasicMaterial({ color: 0x3f2d20 }), spots.length);
  const blobs = snow ? [[0, 1.95, 0, 0.42], [0.32, 1.7, 0.1, 0.26], [-0.28, 1.62, -0.1, 0.22]] : [[0, 2.15, 0, 0.9], [0.52, 1.85, 0.2, 0.62], [-0.48, 1.8, -0.2, 0.58], [0.1, 2.7, -0.1, 0.52]];
  const leaves = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial(), spots.length * blobs.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  spots.forEach(([x, y, s], i) => {
    m4.compose(v.set(W(x), 0.8 * s, Zof(y)), q, sc.set(s, 1.6 * s, s)); trunks.setMatrixAt(i, m4);
    blobs.forEach(([dx, dy, dz, rr], k) => {
      m4.compose(v.set(W(x) + dx * s, dy * s, Zof(y) + dz * s), q, sc.setScalar(rr * s)); leaves.setMatrixAt(i * blobs.length + k, m4);
      leaves.setColorAt(i * blobs.length + k, col.set(D.leaf[(i + k) % D.leaf.length]));
    });
  });
  group.add(trunks, leaves);

  /* ---- the glow of every lamp, and (in winter) the snow coming down: two sets of points ---- */
  const lp = []; for (const [x, y] of lamps) lp.push(W(x), 3.3, Zof(y));
  const glows = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)),
    new THREE.PointsMaterial({ map: glowTex, color: 0xffd9a0, size: 3.4, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
  group.add(glows);
  /* two real lights on your sidewalk, so the people passing are seen and not silhouettes */
  for (const [x, y] of [[-4, -1.6], [door + 2.5, -1.6]]) { const L = new THREE.PointLight(0xffcf90, 60, 13, 1.3); L.position.set(W(x), 3.1, Zof(y)); group.add(L); }
  let flakes = null;
  if (snow) {
    const r = rnd(5), n = 420, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = W(X0 + r() * (X1 - X0)); a[i * 3 + 1] = r() * 9; a[i * 3 + 2] = Zof(-17 + r() * 40); }
    flakes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 0.13, transparent: true, opacity: 0.85, depthWrite: false }));
    group.add(flakes);
  }

  /* ---- cars: two along the front, one on the side street. Each is one small mesh, moved every frame ---- */
  const car = (color) => {
    const C = new Batch();   // built around the room's own origin (4, 7), so the mesh's position is the car's
    C.box(2, 6, 6.18, 7.82, 0.28, 0.82, color); C.box(2.9, 4.9, 6.28, 7.72, 0.82, 1.3, 0x151a24, snow ? 0x9aa4b0 : color);
    for (const dx of [2.75, 5.25]) for (const dy of [6.25, 7.75]) C.cyl(dx, dy, 0.3, 0, 0.6, 0x0c0c0e, 8);
    C.box(5.98, 6.03, 6.3, 6.7, 0.5, 0.68, 0xfff2c0); C.box(5.98, 6.03, 7.3, 7.7, 0.5, 0.68, 0xfff2c0);
    C.box(1.97, 2.02, 6.3, 6.7, 0.52, 0.68, 0xff3a3a); C.box(1.97, 2.02, 7.3, 7.7, 0.52, 0.68, 0xff3a3a);
    const m = C.mesh(flat); group.add(m); return m;
  };
  const span = X1 - X0 + 10;
  const cars = [
    { m: car(0x234f8f), lane: -4.9, v: 5.2, at: 3 },
    { m: car(0x7d2a2c), lane: -7.4, v: -4.4, at: 17 },
  ];
  /* ---- people on your sidewalk: the renderer draws them with the same rig as everyone else ---- */
  const walkers = [
    { x: -9, y: -1.25, v: 1.15, look: 11 }, { x: 2, y: -1.8, v: -1.0, look: 23 },
    { x: east - 2, y: -1.5, v: 1.25, look: 37 }, { x: -3, y: -9.9, v: -1.1, look: 53 },
  ];
  const wspan = X1 - X0;
  function update(time) {
    for (const c of cars) {
      if (c.side != null) { const y = -9 + ((time * c.v + c.at) % 34 + 34) % 34; c.m.position.set(W(c.side), 0, Zof(y)); c.m.rotation.y = Math.PI / 2; }
      else { const x = X0 - 5 + (((time * c.v + c.at) % span) + span) % span; c.m.position.set(W(x), 0, Zof(c.lane)); c.m.rotation.y = c.v < 0 ? Math.PI : 0; }
    }
    for (const w of walkers) w.at = X0 + (((w.x - X0 + time * w.v) % wspan) + wspan) % wspan;
    if (flakes) { const a = flakes.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - 0.02 - (i % 5) * 0.004; if (y < 0) y += 9; a.setY(i, y); } a.needsUpdate = true; }
  }
  update(0);
  /* a new season or a bigger pub builds the street again: what this one made is let go */
  const dispose = () => group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map && o.material.map !== glowTex) o.material.map.dispose(); o.material.dispose(); } });
  return { group, update, walkers, season, dispose };
}
