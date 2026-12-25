/* Run The Pub: the pour, up close, from the bartender's eyes.
 *
 * When the bartender steps up to a tap or the speed rail, the camera leaves
 * the room and drops into this little set: the bar top in front of you, the
 * glass on the drip tray under the spout, the tap handle (or the bottle), the
 * back bar's lights soft behind. Each drink has its own glass: a pint, a shot,
 * a tall glass, a wine glass on its stem, a rocks glass, a martini glass, a
 * coupe, a copper mug. Hold and the handle pulls, the stream runs
 * and the glass fills with its head of foam. The green rings on the glass
 * are the band: let go between them. Past the top it runs down the side.
 *
 * Drawing only: the fill is the sim's (S.player.fill). This file is handed
 * the bar top's colour and the drinks; it imports nothing from the game. */
import * as THREE from './three.min.js?v=1';
import { glow, Prop, PLAIN } from './room.js?v=102';
import { studio, chrome as chromeOf, lacquer, handleGeometry, shine, isLite, after, HASH2, backlit } from './look.js?v=36';
import { createPeople } from './people.js?v=58';
import { oneBottle, bottleFor, createBottleSet } from './bottles.js?v=30';

/* THE RENDERED LOOK (the owner, 2026-12-02): this set is lit like the brand mark. Chrome, the lacquered bar
   top, the glass and the beer reflect the studio in look.js at full strength. */
export function createPov(cfg, renderer, C) {
  const scene = new THREE.Scene();
  const env = renderer ? studio(renderer) : null;
  scene.background = new THREE.Color(0x140c0a);
  scene.fog = new THREE.Fog(0x140c0a, 6, 14);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 40);
  camera.position.set(0, 1.55, 2.25);
  camera.lookAt(0, 0.62, 0);

  const fill = new THREE.HemisphereLight(0x9a7a68, 0x1a100c, 0.7); scene.add(fill);
  const key = new THREE.SpotLight(0xffc48a, 30, 10, 0.7, 0.6, 1.2);
  key.position.set(0.6, 3.4, 1.4); key.target.position.set(0, 0.6, -0.2); scene.add(key, key.target);
  const rim = new THREE.PointLight(0xff5a9a, 4, 6, 1.5); rim.position.set(-1.6, 1.6, -2.4); scene.add(rim);

  /* THE HOUR (`dusk.js`): early on a little of the evening reaches the glass, gold first and then blue. By dark, and
     whenever the caller has nothing to say, it is the light above, unchanged. */
  const NIGHT_FILL = fill.color.clone(), NIGHT_KEY = key.color.clone(), NIGHT_WALL = new THREE.Color(0x2a1812);
  const GOLD = new THREE.Color(0xe0b090), BLUE = new THREE.Color(0x8088b8), GOLD_KEY = new THREE.Color(0xffb870), GOLD_WALL = new THREE.Color(0x76583e);
  function setHour(golden, blue) {
    fill.color.copy(NIGHT_FILL).lerp(BLUE, blue * 0.5).lerp(GOLD, golden); fill.intensity = 0.7 + 0.45 * golden + 0.1 * blue;
    key.color.copy(NIGHT_KEY).lerp(GOLD_KEY, golden); key.intensity = 30 + 8 * golden; backWall.material.color.copy(NIGHT_WALL).lerp(GOLD_WALL, golden);
  }

  /* the bar top, and the back bar out of focus behind it */
  const topMat = boarded(lacquer({ color: 0x3a1f12, roughness: 0.45, metalness: 0.1 }));
  const top = new THREE.Mesh(new THREE.BoxGeometry(6, 0.12, 2.4), topMat); top.position.set(0, -0.06, 0.2); scene.add(top);
  /* THE DRIP TRAY on its rubber mat, made on the bench like the room's (`props.js`): a rolled rim, a slotted grate, and the
     mat's studs. Two meshes, the painted parts of the set and the metal ones, however much is in them */
  const wares = new Prop(2600), metal = new Prop(900); wares.go(4, 7); metal.go(4, 7); wares.as(PLAIN);
  wares.bx(-0.95, 0.95, 0, 0.012, -0.5, 0.56, 0x17191b, { r: 0.006 }); for (let i = 0; i < 26; i++) for (const z of [-0.46, 0.44, 0.48, 0.52]) wares.push(-0.9 + i * 0.072, 0.012, z).lathe([[0.012, 0], [0.008, 0.007], [0, 0.007]], 5, 0x33383c).pop();
  metal.bx(-0.65, 0.65, 0.01, 0.036, -0.4, 0.4, 0x8a9298, { r: 0.01 });
  for (const z of [-0.39, 0.39]) metal.rod([-0.64, 0.04, z], [0.64, 0.04, z], 0.016, 0xc7ccd1, 8); for (const x of [-0.64, 0.64]) metal.rod([x, 0.04, -0.39], [x, 0.04, 0.39], 0.016, 0xc7ccd1, 8);
  for (let i = 0; i < 25; i++) for (const [a, b] of [[-0.34, -0.02], [0.02, 0.34]]) wares.lay(-0.59 + i * 0.048, -0.566 + i * 0.048, a, b, 0.0375, 0x0c0e10);
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ color: 0x2a1812, roughness: 1 })); backWall.position.set(0, 2, -4.5); scene.add(backWall);
  const bokehCols = [0xff5a9a, 0xffb060, 0xffe0a8, 0x5ad6ff, 0xffb060, 0xff8a3d];
  for (let i = 0; i < 22; i++) {
    const g = glow(bokehCols[i % bokehCols.length], 0.4 + (i * 37 % 7) * 0.08, 0.35 + (i % 3) * 0.1);
    g.position.set(-4 + (i * 53 % 80) / 10, 0.9 + (i * 29 % 25) / 10, -3.6 - (i % 4) * 0.2); scene.add(g);
  }
  /* the back bar behind, out of focus: your stock (setShelf), the same bottles as in the room, big at this distance */
  const shelfSet = createBottleSet(env); shelfSet.group.position.set(0, 1.05, -3.3); scene.add(shelfSet.group);
  wares.bx(-3.5, 3.5, 0.99, 1.05, -3.55, -3.05, 0x3a2216, { r: 0.014, under: true }); wares.bx(-3.5, 3.5, 0.93, 0.99, -3.55, -3.1, 0x2a1810, { r: 0.01, under: true });
  for (const x of [-2.4, -0.8, 0.8, 2.4]) wares.push(x, 0.93, -3.55, 0, -Math.PI / 2).sawn([[0, 0], [0.4, 0], [0.38, -0.06], [0.14, -0.14], [0.05, -0.32], [0, -0.34]], -0.035, 0.035, 0x3a2216, { back: true }).pop();
  for (let i = 0; i < 9; i++) wares.patch(-2.95 + i * 0.72, -2.83 + i * 0.72, 0.998, 1.042, -3.048, 0xe8dcb0);   // price tags
  metal.rod([-3.5, 1.16, -3.07], [3.5, 1.16, -3.07], 0.012, 0xc99a4a, 6); for (const x of [-3.2, -1.6, 0, 1.6, 3.2]) metal.rod([x, 1.05, -3.07], [x, 1.16, -3.07], 0.01, 0xc99a4a, 5);
  for (const [p, m] of [[wares, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })], [metal, chromeOf()]]) scene.add(p.mesh(m));
  let shelfKey = '';
  function setShelf(list) {
    const k = list.map(b => b.key).join(','); if (k === shelfKey) return; shelfKey = k;
    const n = Math.min(16, list.length), gap = 0.36;
    shelfSet.set(list.slice(0, n).map((b, i) => ({ ...b, level: b.level == null ? 1 : b.level, x: (i - (n - 1) / 2) * gap, y: 0, z: 0, yaw: -Math.PI / 2, s: 1.25 })));
  }

  /* THE TAP, as in the brand mark: a chrome tower, a spout that bends down to the nozzle, and a lacquered
     handle with gold bands that you pull toward you */
  const chrome = chromeOf();
  const tap = new THREE.Group(); scene.add(tap);
  const towerPts = [[0, 0], [0.19, 0], [0.19, 0.04], [0.15, 0.08], [0.13, 0.2], [0.13, 1.55], [0.16, 1.6], [0.16, 1.68], [0.1, 1.72], [0, 1.72]];
  const tower = new THREE.Mesh(new THREE.LatheGeometry(towerPts.map(([r, y]) => new THREE.Vector2(r, y)), 40), chrome); tower.position.set(0, 0, -0.55); tap.add(tower);
  const bend = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 1.45, -0.45), new THREE.Vector3(0, 1.45, -0.1), new THREE.Vector3(0, 1.38, -0.1));
  const spout = new THREE.Mesh(new THREE.TubeGeometry(bend, 24, 0.045, 20), chrome); tap.add(spout);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.1, 24), chrome); nozzle.position.set(0, 1.33, -0.1); tap.add(nozzle);
  const nozRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.01, 10, 28), chrome); nozRing.rotation.x = Math.PI / 2; nozRing.position.set(0, 1.285, -0.1); tap.add(nozRing);
  const pivot = new THREE.Group(); pivot.position.set(0, 1.5, -0.4); tap.add(pivot);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 24), chrome); collar.position.y = 0.02; pivot.add(collar);
  const handleMat = lacquer({ color: 0xf2c14e, roughness: 0.28 });
  const handle = new THREE.Mesh(handleGeometry(), handleMat); handle.scale.set(0.62, 0.62, 0.62); handle.position.y = 0.05; pivot.add(handle);
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffb43d, metalness: 0.75, roughness: 0.22 });
  for (const y of [0.13, 0.6]) { const r = new THREE.Mesh(new THREE.TorusGeometry(y < 0.3 ? 0.073 : 0.089, 0.012, 10, 32), goldMat); r.rotation.x = Math.PI / 2; r.position.y = y; pivot.add(r); }
  const labelCan = document.createElement('canvas'); labelCan.width = 64; labelCan.height = 256;
  const labelTex = new THREE.CanvasTexture(labelCan); labelTex.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.36), new THREE.MeshBasicMaterial({ map: labelTex, transparent: true })); label.position.set(0, 0.36, 0.083); label.rotation.x = -0.05; pivot.add(label);
  /* NO HANDS (the owner, 2026-12-03, of the pour view: "I don't want these type of hands to be in the game.
     Id also like to minimize the amount of arms and hands in this view as much as we can"). The pint stands on the
     drip tray under the spout, the tap handle pulls itself, the bottle tips itself. */

  /* WHO YOU ARE POURING FOR (the owner, 2026-12-03: "you can only see an arm"). The guests waiting at the
     bar sit across it from you, at their size in this set: the one this drink is for in front, the next
     ones along the bar. Drawn with the room's own people (people.js), so they look the same up close. */
  const GK = 1.7, crowd = new THREE.Group(); crowd.scale.setScalar(GK); crowd.position.y = -1.15 * GK; scene.add(crowd);
  const folk = C ? createPeople(THREE, crowd, { W: x => x, Zof: y => y, C, MAXF: 4, near: 1 }) : null;
  const SPOTS = [[-1.05, -2.3], [1.75, -2.6], [-2.6, -2.9]];
  function putGuests(list, t, dt) {
    if (!folk) return;
    folk.begin();
    (list || []).slice(0, SPOTS.length).forEach((g, i) => {
      if (known.get(whoIs(g)) !== true) return;   // not made yet: in the next frame or two (`expect`)
      const [x, z] = SPOTS[i];
      folk.put('g' + g.id, x / GK, z / GK, Math.atan2(-x, -z) * 0.5, g.cheer ? 'cheer' : 'sit', t + g.id, g.sway || 0, g.look, { shirt: g.shirt, ...g.wear, talk: !g.cheer && i === 0 }, dt);
    });
    folk.end();
  }

  const whoIs = (g) => g.id + ':' + g.look + ':' + g.shirt, known = new Map();

  /* THE BOTTLE, for a shot: tipped over the glass while you hold */
  const bottleG = new THREE.Group(); scene.add(bottleG);
  /* A REAL BOTTLE (bottles.js): the drink's own shape, label, cap and level, with a chrome pourer in its neck.
     Its base sits 0.31 under the pivot, so it tips about its middle. */
  const bottle = new THREE.Group(), BK = 0.84;
  const neck = new THREE.Object3D();
  const pourer = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.028, 0.12, 12), chrome); pourer.position.y = 0.58;
  bottle.add(neck, pourer); bottleG.add(bottle);
  /* each bottle is made once and kept: picking one shows it */
  const bottles = new Map(); let real = null;
  function bottleOf(id, isIng) {
    const k = id + !!isIng; let q = bottles.get(k); if (q) return q;
    const b = bottleFor(cfg, id, isIng) || { style: 'liqueur', name: (isIng ? cfg.ingredients[id] : cfg.drinks[id] || {}).name || '', color: '#c98a3a' };
    q = oneBottle(env); q.show({ ...b, level: 0.8 }); q.style = b.style;
    q.group.scale.setScalar(BK); q.group.position.y = -0.31; q.group.visible = false; bottle.add(q.group); bottles.set(k, q); return q;
  }
  /* show the bottle a drink (or a recipe's ingredient) is poured from */
  function showBottle(id, isIng) {
    const q = bottleOf(id, isIng); if (q === real) return;
    if (real) real.group.visible = false; real = q; q.group.visible = true;
    pourer.position.y = -0.31 + q.top(q.style) * BK + 0.03;
  }
  /* THE MIXING TIN, for a shaken or stirred cocktail's second step: it shakes (or the spoon turns) while you wait,
     then tips itself over the glass like the bottle */
  const tin = new THREE.Group(); tin.visible = false; bottleG.add(tin);
  const steel = new THREE.MeshStandardMaterial({ color: 0xd8dde2, metalness: 0.85, roughness: 0.28 });   // brushed, so it reads in the dark set
  const tinBody = new THREE.Mesh(new THREE.LatheGeometry([[0, -0.3], [0.1, -0.3], [0.13, 0.2], [0.135, 0.22], [0.12, 0.24]].map(([r, y]) => new THREE.Vector2(r, y)), 32), steel); tin.add(tinBody);
  const tinCap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.115, 0.22, 28), steel); tinCap.position.y = 0.34; tin.add(tinCap);
  const tinLip = new THREE.Object3D(); tinLip.position.y = 0.46; tin.add(tinLip);
  const spoon = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 6), chrome); spoon.position.set(0.04, 0.2, 0); spoon.rotation.z = 0.15; tin.add(spoon);

  /* THE SODA GUN, for the mixer: a chrome head on a black hose, held over the glass */
  const gunG = new THREE.Group(); scene.add(gunG);
  const hoseMat = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.6 });
  const hose = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.6, 8), hoseMat); hose.position.set(-0.2, 0.85, -0.25); hose.rotation.set(-0.35, 0, 0.3); gunG.add(hose);
  const gun = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 0.14), chrome); gunG.add(gun);
  const gunTip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.1, 8), chrome); gunTip.position.y = -0.2; gunG.add(gunTip);
  const buttons = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.02), new THREE.MeshStandardMaterial({ color: 0x2a2a2a })); buttons.position.set(0, 0.05, 0.08); gunG.add(buttons);

  /* ---------------------------------------------------------------- THE GLASS AND THE LIQUID
     The liquid is drawn as a full glass of drink clipped by a level plane in
     world space, so its surface stays flat while the glass tilts. On top of
     it a surface disc ripples where the stream lands and sloshes as the glass
     comes upright. Beer gets a head of foam between two planes, bubbles rise
     through it, the stream arcs out of a bottle under gravity, and splashes
     and drips are little particles. All of it is drawing: the fill is the
     sim's, smoothed between its ticks. */
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.16, side: THREE.DoubleSide, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.2, depthWrite: false });
  const levelPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const foamTop = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), foamBottom = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const liquidMat = backlit(new THREE.MeshPhysicalMaterial({ color: 0xf2c14e, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.92, emissive: 0x5a2c00, emissiveIntensity: 0.35, clippingPlanes: [levelPlane], side: THREE.DoubleSide }), 0.5, 0, 0.75);
  const foamMat = new THREE.MeshStandardMaterial({ color: 0xfff6e6, roughness: 0.85, clippingPlanes: [foamTop, foamBottom], side: THREE.DoubleSide });
  const surfMat = new THREE.MeshStandardMaterial({ color: 0xf6d27a, roughness: 0.25, transparent: true, opacity: 0.95, emissive: 0x3a2400, emissiveIntensity: 0.25, side: THREE.DoubleSide });
  const streamMat = new THREE.MeshPhysicalMaterial({ color: 0xf2c14e, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.9, emissive: 0x7a3a00, emissiveIntensity: 0.45 });
  const bubbleMat = new THREE.MeshBasicMaterial({ color: 0xfff8e0, transparent: true, opacity: 0.55, clippingPlanes: [levelPlane] });
  const dropMat = new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.1, transparent: true, opacity: 0.9 });
  const iceMat = new THREE.MeshPhysicalMaterial({ color: 0xeef8ff, roughness: 0.1, transparent: true, opacity: 0.5, clearcoat: 1, depthWrite: false });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x5fd38a }), dimMat = new THREE.MeshBasicMaterial({ color: 0xfff3df, transparent: true, opacity: 0.45 }), overMat = new THREE.MeshBasicMaterial({ color: 0xff5a5a, transparent: true, opacity: 0.6 });
  /* a straight glass is [h, r0, r1]; a glass on a stem has its bowl as a profile ([radius, height] from the foot),
     where the drink starts (`from`) and how high a full pour reaches (`to`) */
  const shape = { pint: { h: 0.95, r0: 0.2, r1: 0.27 }, shot: { h: 0.42, r0: 0.14, r1: 0.17 }, highball: { h: 1.0, r0: 0.19, r1: 0.21 },
    rocks: { h: 0.5, r0: 0.2, r1: 0.22, from: 0.08, to: 0.36 },
    mug: { h: 0.62, r0: 0.21, r1: 0.23, from: 0.05, to: 0.56, mug: true },
    wine: { h: 1.0, stem: 0.4, bowl: [[0.02, 0.4], [0.13, 0.45], [0.2, 0.55], [0.22, 0.66], [0.21, 0.8], [0.18, 1.0]], from: 0.41, to: 0.68 },
    martini: { h: 0.82, stem: 0.44, bowl: [[0.01, 0.44], [0.12, 0.56], [0.24, 0.7], [0.33, 0.82]], from: 0.45, to: 0.78 },
    coupe: { h: 0.66, stem: 0.44, bowl: [[0.02, 0.44], [0.15, 0.47], [0.24, 0.54], [0.28, 0.62], [0.285, 0.66]], from: 0.45, to: 0.62 } };
  /* which glass a drink is poured into */
  const glassOf = (D) => D.kind === 'shot' ? 'shot' : D.kind === 'mixed' ? 'highball' : D.kind === 'wine' ? 'wine' : D.kind === 'rocks' ? 'rocks'
    : D.kind === 'cocktail' ? (D.glass === 'tall' ? 'highball' : D.glass) : 'pint';
  const copper = new THREE.MeshStandardMaterial({ color: 0xc8703a, metalness: 0.9, roughness: 0.3 });
  const pivotG = new THREE.Group(); scene.add(pivotG);           // the glass's foot: it tilts about here
  const glassG = new THREE.Group(); pivotG.add(glassG);
  /* a recipe's steps: each ingredient and the level its line sits at (the sim's recipeOf, drawn) */
  function stepsOf(D) {
    if (!D.recipe) return null;
    let R = 0; for (const x of D.recipe) R += x[1];
    const full = cfg.recipe.line * cfg.pour.full; let c = 0;
    return D.recipe.map(([ing, n]) => { c += n; return { ing, to: full * c / R, I: cfg.ingredients[ing] }; });
  }
  let recNow = null;
  let curGreen = false, cur = null, kindNow = 'pint', mixed = false, rings = [], liquid = null, foam = null, bubbles = null, S0 = shape.pint, cube = null;

  /* the surface: a disc of rings and spokes, so it can ripple */
  const surfGeo = (() => {
    const R = 9, A = 36, pos = [], idx = [];
    pos.push(0, 0, 0);
    for (let r = 1; r <= R; r++) for (let a = 0; a < A; a++) { const t = a / A * Math.PI * 2; pos.push(Math.cos(t) * r / R, 0, Math.sin(t) * r / R); }
    for (let a = 0; a < A; a++) idx.push(0, 1 + (a + 1) % A, 1 + a);
    for (let r = 1; r < R; r++) for (let a = 0; a < A; a++) {
      const p = 1 + (r - 1) * A + a, q = 1 + (r - 1) * A + (a + 1) % A, p2 = p + A, q2 = q + A;
      idx.push(p, q, q2, p, q2, p2);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  })();
  const base0 = surfGeo.attributes.position.array.slice();
  const surface = new THREE.Mesh(surfGeo, surfMat); scene.add(surface);

  /* the stream, rebuilt each frame along its curve */
  let stream = null;
  const streamPts = Array.from({ length: 18 }, () => new THREE.Vector3());
  function setStream(on, from, to, arc, r, t, via) {
    if (stream) { scene.remove(stream); stream.geometry.dispose(); stream = null; }
    if (!on) return;
    /* a bottle's pour leaves the lip moving sideways and falls under gravity; a tap falls straight */
    const n = streamPts.length - 1;
    for (let i = 0; i <= n; i++) {
      const k = i / n, p = streamPts[i];
      p.set(from.x + (to.x - from.x) * (arc ? Math.sqrt(k) : k), from.y + (to.y - from.y) * k * k * (arc ? 1 : 0) + (arc ? 0 : (to.y - from.y) * k), from.z + (to.z - from.z) * k);
      if (arc) p.y = from.y + (to.y - from.y) * k;
      if (arc) p.x = from.x + (to.x - from.x) * (1 - (1 - k) * (1 - k));
      /* from a tap into a tipped glass: straight down to the wall (via), then along the wall to the beer */
      if (via) { if (k <= 0.5) p.set(from.x, from.y + (via.y - from.y) * k * 2, from.z); else p.copy(via).lerp(to, (k - 0.5) * 2); }
      const wob = Math.sin(t * 31 + k * 9) * 0.006 * k * (via ? 0.4 : 1);
      p.x += wob; p.z += Math.cos(t * 27 + k * 7) * 0.004 * k;
    }
    const curve = new THREE.CatmullRomCurve3(streamPts);
    stream = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, r, 8, false), streamMat); scene.add(stream);
  }

  /* splashes and drips: a small pool of particles with gravity */
  const DROPS = 40, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 6, 4), dropMat, DROPS); drops.frustumCulled = false; scene.add(drops);
  const dp = Array.from({ length: DROPS }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, wall: false }));
  const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3();
  let rr = 1;
  const rnd = () => { rr = (rr * 16807) % 2147483647; return rr / 2147483647; };
  function spawn(x, y, z, vx, vy, vz, wall) { const d = dp.find(o => o.life <= 0); if (!d) return; Object.assign(d, { life: wall ? 0.9 : 0.35 + rnd() * 0.2, x, y, z, vx, vy, vz, wall }); }

  /* the tray beside the glass: three spots, and a glass on each that is poured */
  const tray = new THREE.Group(); tray.position.set(0.95, 0.0, 0.42); scene.add(tray);
  const trayMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3c, metalness: 0.95, roughness: 0.2 });
  const trayDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.035, 32), trayMat); trayDisc.position.y = 0.018; tray.add(trayDisc);
  const trayRim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.02, 6, 40), trayMat); trayRim.rotation.x = Math.PI / 2; trayRim.position.y = 0.04; tray.add(trayRim);
  /* a spot for each drink the biggest tray carries; the rings show for as many as yours does (`traySize`) */
  const SLOTS = [[-0.27, 0.14], [0, 0.14], [0.27, 0.14], [-0.27, -0.14], [0, -0.14], [0.27, -0.14]];
  const slotRing = SLOTS.map(([x, z]) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.008, 6, 28), new THREE.MeshBasicMaterial({ color: 0xffcf7a, transparent: true, opacity: 0.6 })); r.rotation.x = Math.PI / 2; r.position.set(x, 0.045, z); tray.add(r); return r; });
  /* A DRINK ON THE TRAY, as it looks: a nonic pint with its head, a shot glass with its thick base, a tall
     glass with ice and a lime, a used glass with the foam's lace down the inside, a basket of food. Each is
     made once per slot when what is on it changes. */
  const turn = (pts, n) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n || 28);
  const miniGlass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, transparent: true, opacity: 0.22, clearcoat: 1, envMapIntensity: 2.4, side: THREE.DoubleSide, depthWrite: false });
  const miniFoam = new THREE.MeshStandardMaterial({ color: 0xfff4e0, roughness: 0.9 });
  const lace = new THREE.MeshStandardMaterial({ color: 0xf4ead6, roughness: 0.9, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
  const lime = new THREE.MeshStandardMaterial({ color: 0x8fd14f, roughness: 0.5 });
  const SHAPES = {
    /* [outer profile of the glass, the drink's height in it, radius of the drink at the bottom and top] */
    pint: { glass: [[0, 0], [0.072, 0], [0.074, 0.02], [0.074, 0.03], [0.08, 0.2], [0.088, 0.235], [0.086, 0.27], [0.09, 0.3]], base: 0.02, top: 0.255, r0: 0.068, r1: 0.084 },
    shot: { glass: [[0, 0], [0.055, 0], [0.056, 0.04], [0.062, 0.13]], base: 0.04, top: 0.115, r0: 0.045, r1: 0.055 },
    highball: { glass: [[0, 0], [0.064, 0], [0.065, 0.025], [0.068, 0.34]], base: 0.025, top: 0.29, r0: 0.06, r1: 0.063 },
    rocks: { glass: [[0, 0], [0.07, 0], [0.072, 0.03], [0.075, 0.16]], base: 0.03, top: 0.11, r0: 0.066, r1: 0.07 },
    mug: { glass: [[0, 0], [0.072, 0], [0.075, 0.2]], base: 0.01, top: 0.18, r0: 0.068, r1: 0.072, mug: true },
    /* on a stem: the bowl's profile, and how high the drink stands in it */
    wine: { stem: 0.13, bowl: [[0.008, 0.13], [0.045, 0.15], [0.07, 0.19], [0.075, 0.23], [0.07, 0.28], [0.062, 0.33]], top: 0.235 },
    martini: { stem: 0.14, bowl: [[0.004, 0.14], [0.11, 0.26]], top: 0.245 },
    coupe: { stem: 0.14, bowl: [[0.008, 0.14], [0.06, 0.16], [0.09, 0.19], [0.1, 0.22]], top: 0.205 },
  };
  const miniKind = (D) => D.kind === 'shot' ? 'shot' : D.kind === 'mixed' ? 'highball' : D.kind === 'wine' ? 'wine' : D.kind === 'rocks' ? 'rocks'
    : D.kind === 'cocktail' ? (D.glass === 'tall' ? 'highball' : D.glass) : 'pint';
  function miniDrink(id) {
    const g = new THREE.Group(), D = cfg.drinks[id];
    if (id === 'charcuterie') {
      /* a wooden board: cheese, rolled meat, a few slices of bread */
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.018, 0.16), new THREE.MeshStandardMaterial({ color: 0x9a6a3a, roughness: 0.7 })); board.position.y = 0.009; g.add(board);
      const cheese = new THREE.MeshStandardMaterial({ color: 0xf2d27a, roughness: 0.6 }), meat = new THREE.MeshStandardMaterial({ color: 0xb8443a, roughness: 0.5 }), bread = new THREE.MeshStandardMaterial({ color: 0xd8a060, roughness: 0.8 });
      for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 0.035), cheese); c.position.set(-0.08 + i * 0.03, 0.034, -0.03 + (i % 2) * 0.03); c.rotation.y = i; g.add(c); }
      for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 12), meat); m.rotation.z = Math.PI / 2; m.position.set(0.04 + (i % 2) * 0.04, 0.033, -0.04 + Math.floor(i / 2) * 0.05); g.add(m); }
      for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 0.03), bread); b.position.set(-0.07 + i * 0.012, 0.024 + i * 0.008, 0.05); b.rotation.set(0.3, 0.2, 0); g.add(b); }
      return g;
    }
    if (D && D.kind === 'food') {
      /* a red basket, its paper, and the food piled on it */
      const basket = new THREE.Mesh(turn([[0, 0], [0.1, 0], [0.13, 0.06], [0.125, 0.065], [0.095, 0.008], [0, 0.008]], 20), new THREE.MeshStandardMaterial({ color: 0xb8322a, roughness: 0.6, side: THREE.DoubleSide }));
      const paper = new THREE.Mesh(new THREE.CircleGeometry(0.11, 18), new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: 1 })); paper.rotation.x = -Math.PI / 2; paper.position.y = 0.02;
      g.add(basket, paper);
      const food = new THREE.MeshStandardMaterial({ color: D.color, roughness: 0.55 }), fries = id === 'fries';
      for (let i = 0; i < (fries ? 14 : 6); i++) {
        const a = i * 2.4, r = 0.02 + (i % 4) * 0.018;
        const m = new THREE.Mesh(fries ? new THREE.BoxGeometry(0.016, 0.016, 0.1) : new THREE.CapsuleGeometry(0.022, 0.035, 3, 8), food);
        m.position.set(Math.cos(a) * r, 0.04 + (i % 3) * 0.012, Math.sin(a) * r); m.rotation.set(i * 0.7, a, i * 0.4); g.add(m);
      }
      return g;
    }
    const empty = id === 'empties';
    const kind = empty ? 'pint' : miniKind(D), S = SHAPES[kind];
    if (S.bowl) {
      /* a glass on a stem: the foot, the stem, the bowl, and the drink in the bowl up to its line */
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.008, 20), miniGlass); foot.position.y = 0.004;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.007, S.stem, 8), miniGlass); stem.position.y = S.stem / 2;
      const bowl = new THREE.Mesh(turn(S.bowl), miniGlass); bowl.renderOrder = 2;
      const inside = S.bowl.filter(([, y]) => y <= S.top).map(([r, y]) => [r * 0.92, y]);
      const last = S.bowl.find(([, y]) => y > S.top), prevP = inside[inside.length - 1];
      if (last && prevP) { const k = (S.top - prevP[1]) / (last[1] - prevP[1]); inside.push([(prevP[0] + (last[0] * 0.92 - prevP[0]) * k), S.top]); }
      const col = new THREE.Color(D.color);
      const drink = new THREE.Mesh(turn([[0, S.bowl[0][1]]].concat(inside, [[0, S.top]])), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.88, emissive: col, emissiveIntensity: 0.15 }));
      g.add(foot, stem, drink, bowl);
      return g;
    }
    const glass = new THREE.Mesh(turn(S.glass), S.mug ? copper : miniGlass); glass.renderOrder = 2; g.add(glass);
    const thick = new THREE.Mesh(new THREE.CylinderGeometry(S.r0 + 0.004, S.glass[1][0], S.base, 24), miniGlass); thick.position.y = S.base / 2; g.add(thick);
    if (empty) {
      /* the dregs, and rings of foam left down the inside */
      const dreg = new THREE.Mesh(new THREE.CylinderGeometry(S.r0, S.r0, 0.012, 24), new THREE.MeshStandardMaterial({ color: 0xc89a3a, roughness: 0.2, transparent: true, opacity: 0.7 })); dreg.position.y = S.base + 0.006; g.add(dreg);
      for (const y of [0.09, 0.15, 0.21]) { const rr = S.r0 + (S.r1 - S.r0) * (y / S.top); const l = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 0.012, 24, 1, true), lace); l.position.y = y; g.add(l); }
      return g;
    }
    const col = new THREE.Color(D.color), beer = D.kind === 'beer';
    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(S.r1, S.r0, S.top - S.base, 24), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.12, clearcoat: 1, transparent: true, opacity: beer ? 0.93 : 0.85, emissive: col, emissiveIntensity: 0.18 }));
    liquid.position.y = S.base + (S.top - S.base) / 2; g.add(liquid);
    if (beer) {
      /* the head: a domed cap of foam just over the rim */
      const head = new THREE.Mesh(new THREE.SphereGeometry(S.r1 + 0.004, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), miniFoam);
      head.position.y = S.top - 0.005; head.scale.y = 0.42; g.add(head);
    }
    if (kind === 'highball') {
      for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), iceMat); c.position.set(Math.sin(i * 2.1) * 0.025, S.top - 0.03 - i * 0.05, Math.cos(i * 2.1) * 0.025); c.rotation.set(i, i * 0.6, 0.3); g.add(c); }
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 16, 1, false, 0, Math.PI), lime); w.rotation.set(Math.PI / 2, 0, 0.4); w.position.set(S.r1 - 0.01, S.top + 0.03, 0); g.add(w);
    }
    if (kind === 'rocks' && (D.ice || D.kind === 'cocktail')) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.075), iceMat); c.position.set(0, S.top - 0.03, 0); c.rotation.set(0.1, 0.6, 0); g.add(c); }
    if (kind === 'shot') { const top = new THREE.Mesh(new THREE.CircleGeometry(S.r1, 20), new THREE.MeshStandardMaterial({ color: col.clone().lerp(new THREE.Color(0xffffff), 0.2), roughness: 0.1 })); top.rotation.x = -Math.PI / 2; top.position.y = S.top; g.add(top); }
    return g;
  }
  /* one of each is made and kept, out of sight. What stands on the tray is a copy of it, in the same shapes and paint */
  const unseen = new THREE.Group(); unseen.visible = false; scene.add(unseen);
  const minis = new Map(), miniOf = (id) => { let g = minis.get(id); if (!g) { g = miniDrink(id); minis.set(id, g); unseen.add(g); } return g; };
  const mini = SLOTS.map(([x, z]) => {
    const g = new THREE.Group(); g.position.set(x, 0.04, z); g.scale.setScalar(1.05);
    g.visible = false; tray.add(g); return { g, id: null, t0: -1, from: new THREE.Vector3() };
  });
  let trayN = 0;

  /* every kind of glass is made once and kept, with its drink, its head, its bubbles and its rings: picking a drink shows the one it takes */
  const glasses = new Map();
  function glassFor(kind) {
    let q = glasses.get(kind); if (q) return q;
    const s = shape[kind], g = new THREE.Group(); g.visible = false; glassG.add(g);
    let liquid, foam, cube = null;
    if (s.bowl) {
      /* a stem and a foot, and the bowl turned from its profile; the drink is the same bowl a little inside it */
      const lathe = (k, close) => new THREE.LatheGeometry((close ? [[0, s.bowl[0][1]]] : []).concat(s.bowl.map(([r, y]) => [r * k, y])).map(([r, y]) => new THREE.Vector2(r, y)), 48);
      const wall = new THREE.Mesh(lathe(1, false), glassMat);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, s.stem, 16), glassMat); stem.position.y = s.stem / 2;
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.02, 32), glassMat); foot.position.y = 0.01;
      liquid = new THREE.Mesh(lathe(0.94, true), liquidMat);
      foam = new THREE.Mesh(lathe(0.95, true), foamMat);
      g.add(liquid, foam, wall, stem, foot);
    } else {
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(s.r1, s.r0, s.h, 48, 1, true), s.mug ? copper : glassMat); wall.position.y = s.h / 2;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(s.r0, s.r0, kind === 'rocks' ? 0.08 : 0.05, 32), s.mug ? copper : glassMat); base.position.y = kind === 'rocks' ? 0.04 : 0.025;
      liquid = new THREE.Mesh(new THREE.CylinderGeometry(s.r1 * 0.94, s.r0 * 0.94, s.h * 0.96, 32), liquidMat); liquid.position.y = 0.03 + s.h * 0.48;
      foam = new THREE.Mesh(new THREE.CylinderGeometry(s.r1 * 0.95, s.r0 * 0.95, s.h * 0.96, 32), foamMat); foam.position.y = liquid.position.y;
      g.add(liquid, foam, wall, base);
      if (s.mug) { const hd = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 10, 24, Math.PI), copper); hd.rotation.z = -Math.PI / 2; hd.position.set(s.r1 + 0.01, s.h * 0.55, 0); g.add(hd); }
      /* on the rocks: one big clear cube */
      if (kind === 'rocks') { cube = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), iceMat); cube.position.set(0.01, 0.19, 0); cube.rotation.set(0.12, 0.5, 0.05); g.add(cube); }
    }
    if (kind === 'highball') for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), iceMat); c.position.set(Math.sin(i * 2.3) * 0.07, 0.15 + i * 0.17, Math.cos(i * 2.3) * 0.07); c.rotation.set(i, i * 0.7, 0); g.add(c); }
    const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(kind === 'shot' ? 0.006 : kind === 'pint' || kind === 'highball' ? 0.011 : 0.007, 6, 4), bubbleMat, 36); bubbles.frustumCulled = false;
    bubbles.userData.b = Array.from({ length: 36 }, (_, i) => ({ x: 0, y: (i / 36) * s.h, z: 0, v: 0.18 + rnd() * 0.3, a: rnd() * 6.28, r: rnd() }));
    g.add(bubbles);
    const rings = [];
    for (const m of [ringMat, ringMat, dimMat, dimMat, dimMat, overMat]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.008 / (s.r1 || 0.2), 6, 40), m); ring.rotation.x = Math.PI / 2; g.add(ring); rings.push(ring); }
    q = { g, liquid, foam, cube, bubbles, rings }; glasses.set(kind, q); return q;
  }
  function takeGlass(kind) {
    const was = glasses.get(kindNow), q = glassFor(kind); if (was) was.g.visible = false; q.g.visible = true;
    S0 = shape[kind]; kindNow = kind; ({ liquid, foam, cube, bubbles, rings } = q);
  }
  /* where the drink starts in this glass, and how much of the glass a full pour fills */
  const floorOf = () => S0.from != null ? S0.from : 0.04;
  const usable = () => S0.to != null ? S0.to - S0.from : S0.h * 0.92 - 0.04;
  const part = (k) => Math.min(k, cfg.pour.over) / cfg.pour.over * (cfg.pour.over / 1.02);
  const radiusAt = (h) => {
    if (!S0.bowl) return S0.r0 + (S0.r1 - S0.r0) * Math.max(0, Math.min(1, h / S0.h));
    const b = S0.bowl; if (h <= b[0][1]) return b[0][0];
    for (let i = 1; i < b.length; i++) if (h <= b[i][1]) { const k = (h - b[i - 1][1]) / (b[i][1] - b[i - 1][1]); return b[i - 1][0] + (b[i][0] - b[i - 1][0]) * k; }
    return b[b.length - 1][0];
  };

  function setStation(drink, barTopCol, green) {
    const D = cfg.drinks[drink], kind = glassOf(D);
    mixed = !!D.recipe; recNow = stepsOf(D);
    if (cur !== drink || green !== curGreen) {
      takeGlass(kind); cur = drink; curGreen = !!green;
      /* St. Patrick's Day: the beer runs green */
      const col = green && D.kind === 'beer' ? '#4fc23a' : D.color;
      liquidMat.color.set(col); streamMat.color.set(mixed ? recNow[0].I.color : col); dropMat.color.set(col);
      surfMat.color.set(col).lerp(new THREE.Color(0xffffff), 0.15);
      handleMat.color.set(D.color);
      const g = labelCan.getContext('2d'); g.clearRect(0, 0, 64, 256); g.fillStyle = '#1a110e'; g.fillRect(4, 4, 56, 248);
      g.save(); g.translate(32, 128); g.rotate(-Math.PI / 2); g.fillStyle = '#fff3df'; g.font = '900 34px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(D.name.toUpperCase(), 0, 0); g.restore();
      labelTex.needsUpdate = true;
    }
    /* the bar top in its style: [colour, metal]; metal is kept soft, there is nothing up close for it to reflect */
    if (barTopCol != null) { topMat.color.setHex(barTopCol[0]).multiplyScalar(0.75); topMat.metalness = barTopCol[1] * 0.35; topMat.roughness = 0.5 - barTopCol[1] * 0.15; topMat.userData.u.uWood.value = barTopCol[1] < 0.5 && topMat.color.r < 0.4 ? 1 : 0; }
    const shot = kind !== 'pint';
    tap.visible = !shot; bottleG.visible = shot; gunG.visible = false;
    /* the drink's own bottle: a wine in its green glass, a whiskey square, a recipe's first ingredient */
    if (!mixed && shot) showBottle(drink, false);
    bottle.visible = true; tin.visible = false;
    if (cube) cube.visible = D.kind !== 'rocks' || !!D.ice;
    pivotG.position.set(shot ? 0.05 : 0, 0.04, shot ? 0.15 : -0.1);
    tilt = 0; wave = 0; slosh = 0; lastFill = 0; shown = 0;
  }

  /* the state of the moving parts, smoothed frame to frame */
  const NOZ = { x: 0, y: 1.26, z: -0.1 };             // the nozzle's mouth
  let tilt = 0, tiltV = 0, slosh = 0, wave = 0, shown = 0, lastFill = 0, fillT = 0, bottleTip = 0.7, pull = 0, lastT = 0;
  const colA = new THREE.Color(), colB = new THREE.Color(), wp = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3(), via = new THREE.Vector3();
  let viaOn = false;

  function update(o) {
    const { fill, pouring, t, endFill, rate } = o;
    const dt = Math.min(0.05, Math.max(0.001, t - lastT || 0.016)); lastT = t;
    const D = cur ? cfg.drinks[cur] : null;
    /* SMOOTH THE FILL: the sim moves in ticks; between them, carry on at the pour's rate */
    if (fill !== lastFill) { lastFill = fill; fillT = t; }
    const ahead = pouring ? Math.min((t - fillT) * (rate || 0), (rate || 0) * 0.12) : 0;
    const target = endFill != null ? endFill : fill + ahead;
    shown += (target - shown) * Math.min(1, dt * (pouring ? 30 : 10));
    if (!pouring && endFill == null && fill === 0) shown = 0;
    const f = Math.max(0, shown);
    const beer = D && D.kind === 'beer', foamy = beer;

    /* THE PINT stands upright on the drip tray, its mouth under the nozzle. Nothing holds it. */
    const prev = tilt; tilt = 0; tiltV = (tilt - prev) / dt;
    pivotG.rotation.z = 0;
    if (kindNow === 'pint') pivotG.position.set(NOZ.x, 0.04, NOZ.z);
    /* a liquid lags its glass: the surface sloshes against the turn, then settles */
    slosh += (-tiltV * 0.5 - slosh) * Math.min(1, dt * 3); slosh *= Math.pow(0.15, dt);

    /* THE LEVEL, along the glass. A recipe has a line for each ingredient; the one you are on is green */
    const fl = floorOf(), h = fl + part(f) * usable();
    const at = (k) => Math.min(S0.h - 0.01, fl + part(k) * usable());
    const ringAt = (r, y, on) => { r.visible = on; if (!on) return; r.position.y = y; const R = radiusAt(y) + 0.012; r.scale.set(R, R, 1); };
    if (mixed) {
      /* A RECIPE: what is in the glass is `parts` ([ingredient, amount]); `ing` is the one picked, `target` the
         level its line sits at (null for something the recipe does not take) */
      const rec = recNow, done = endFill != null, ps = o.parts || [], I = o.ing ? cfg.ingredients[o.ing] : null;
      /* the colour is the mix so far: each ingredient by how much went in */
      let tot = 0; colA.setRGB(0, 0, 0);
      const addCol = (c, a) => { colB.set(c); colA.r += colB.r * a; colA.g += colB.g * a; colA.b += colB.b * a; tot += a; };
      let sum = 0; for (const [k, a] of ps) { if (cfg.ingredients[k]) addCol(cfg.ingredients[k].color, a); sum += a; }
      if (!done && pouring && I) addCol(I.color, Math.max(0, f - sum));
      if (tot > 0) colA.multiplyScalar(1 / tot); else colA.set((I || rec[0].I).color);
      liquidMat.color.copy(colA);
      surfMat.color.copy(liquidMat.color).lerp(new THREE.Color(0xffffff), 0.15);
      streamMat.color.set((I || rec[0].I).color);
      /* what pours it: the soda gun for a mixer, else the ingredient's bottle. Nothing picked, nothing over the glass. */
      gunG.visible = !done && !!I && !!I.gun; bottleG.visible = !done && !!I && !gunG.visible; tin.visible = false; bottle.visible = true;
      if (bottleG.visible) showBottle(o.ing, true);
      const full = rec[rec.length - 1].to;
      rings.forEach((r, i) => {
        if (i === rings.length - 1) { r.material = overMat; ringAt(r, at(cfg.pour.over), true); }
        else if (i === 0) { r.material = ringMat; ringAt(r, at(o.target || 0), !done && o.target != null); }
        else if (i === 1) { r.material = dimMat; ringAt(r, at(full), !done && (o.target == null || Math.abs(o.target - full) > 0.02)); }
        else ringAt(r, 0, false);
      });
    } else {
      rings.forEach((r, i) => { r.material = i === rings.length - 1 ? overMat : ringMat; ringAt(r, at(i === 0 ? cfg.pour.good : i === 1 ? cfg.pour.full : cfg.pour.over), i < 2 || i === rings.length - 1); });
    }
    const inBand = mixed ? o.target != null && Math.abs(f - o.target) < 0.03 : f >= cfg.pour.good && f <= cfg.pour.full;
    ringMat.color.set(inBand ? 0xb8ffcf : 0x5fd38a);

    /* THE PLANES: the liquid's flat top in the world, and the head of foam on a beer */
    const head = beer ? Math.min(0.12, f * 0.15) + (pouring ? 0.025 : 0) : 0;
    const cos = Math.cos(tilt);
    const worldTop = pivotG.position.y + Math.max(0.035, h) * cos;
    const worldBody = worldTop - head * cos;
    levelPlane.constant = worldBody;
    foamTop.constant = worldTop; foamBottom.constant = -worldBody;
    foam.visible = foamy && f > 0.03;
    liquid.visible = f > 0.01;
    surfMat.color.set(beer ? 0xfff3d8 : liquidMat.color.getHex()).lerp(new THREE.Color(0xffffff), beer ? 0 : 0.12);

    /* THE SURFACE: at the top, flat in the world, ripples from where the stream lands */
    surface.visible = f > 0.01;
    glassG.localToWorld(wp.set(0, Math.max(0.035, h), 0));
    const R = radiusAt(h) * 0.94;
    surface.position.set(wp.x, worldTop + 0.001, wp.z);
    surface.scale.set(R / cos, 1, R);
    wave += ((pouring ? 1 : 0) - wave) * Math.min(1, dt * (pouring ? 8 : 1.5));
    const pos = surfGeo.attributes.position.array, ix = (NOZ.x - wp.x) / (R / cos);   // where the stream hits, in the disc's own units
    for (let i = 0; i < pos.length; i += 3) {
      const x = base0[i], z = base0[i + 2], d = Math.sqrt((x - ix) * (x - ix) + z * z);
      pos[i + 1] = (Math.sin(d * 18 - t * 22) * 0.012 * wave * Math.exp(-d * 2.2) + x * slosh * 0.06 + (beer ? Math.sin(x * 23 + z * 17) * 0.004 : 0)) * (1 - Math.min(1, x * x + z * z) * 0.6);
    }
    surfGeo.attributes.position.needsUpdate = true; surfGeo.computeVertexNormals();

    /* BUBBLES rise through the drink and vanish at the top (the level plane clips them) */
    if (bubbles) {
      const on = (beer || (mixed && D.how !== 'stir') || (D && D.fizz)) && f > 0.05;
      bubbles.visible = on;
      if (on) bubbles.userData.b.forEach((b, i) => {
        b.y += b.v * dt * (pouring ? 1.8 : 1); if (b.y > h) { b.y = 0.05; b.r = rnd(); b.a = rnd() * 6.28; }
        const rr = radiusAt(b.y) * 0.75 * Math.sqrt(b.r);
        b.x = Math.cos(b.a + b.y * 3) * rr; b.z = Math.sin(b.a + b.y * 3) * rr;
        bubbles.setMatrixAt(i, m4.makeTranslation(b.x, b.y, b.z));
      });
      bubbles.instanceMatrix.needsUpdate = true;
    }

    /* THE TAP HANDLE pulls toward you while you hold */
    pull += ((pouring ? 0.55 : 0) - pull) * Math.min(1, dt * 14);
    pivot.rotation.x = pull;
    /* THE BOTTLE tips over smoothly; the soda gun sits over the glass */
    if (bottleG.visible) {
      bottleTip += ((pouring ? 2.05 : 0.6) - bottleTip) * Math.min(1, dt * 7);
      bottle.rotation.z = bottleTip; tin.rotation.z = bottleTip;
      /* waiting to pour, the tin shakes, or the spoon goes round */
      if (tin.visible && !pouring) { if (D.how === 'shake') { tin.position.y = Math.sin(t * 30) * 0.05; tin.rotation.z = bottleTip + Math.sin(t * 30) * 0.12; } else spoon.rotation.y = t * 6; } else tin.position.y = 0;
      /* to the right of the glass, tipping left over it, above its rim */
      const old = kindNow === 'shot' || kindNow === 'highball';
      bottleG.position.set(mixed ? 0.5 : 0.52, old ? (mixed ? 1.2 : 0.95) : S0.h + 0.42, mixed ? 0.15 : 0.12);
    }
    if (gunG.visible) {
      gunG.position.set(pivotG.position.x + 0.02, 1.25 + (pouring ? -0.04 : 0), pivotG.position.z);
    }

    /* THE STREAM: from the nozzle (or the pourer's lip) down to the surface */
    const flowing = pouring && f < cfg.pour.over;
    to.set(pivotG.position.x + Math.sin(-tilt) * h * 0.6 + (bottleG.visible ? 0.02 : 0), worldTop, pivotG.position.z);
    if (cube && cube.visible) cube.position.y = Math.max(0.19, h - 0.08);
    if (gunG.visible) from.set(gunG.position.x, gunG.position.y - 0.25, gunG.position.z);
    else if (bottleG.visible) { (tin.visible ? tinLip : pourer).getWorldPosition(from); }
    else from.set(NOZ.x, NOZ.y, NOZ.z);
    if (!bottleG.visible && !gunG.visible) {
      to.x = from.x;
      /* a tipped pint: the stream falls into the mouth and lands on the low inside wall, then runs down it */
      const sn = Math.sin(tilt), cs = Math.cos(tilt);
      viaOn = false;
      if (sn > 0.08) {
        const P = pivotG.position, inset = 0.02;
        const wall = (u) => { const r = radiusAt(u) - inset; return [P.x - u * sn - r * cs, P.y + u * cs - r * sn]; };
        let u = S0.h * 0.5;
        for (let it = 0; it < 3; it++) { u = (P.x - (radiusAt(u) - inset) * cs - from.x) / sn; u = Math.max(0, Math.min(S0.h, u)); }
        const [hx, hy] = wall(u);
        if (hy > worldTop + 0.02) {
          /* it hits the wall above the beer, and runs down the wall to where the beer meets it */
          let v = u;
          for (let it = 0; it < 3; it++) { v = (worldTop - P.y + (radiusAt(v) - inset) * sn) / cs; v = Math.max(0, Math.min(u, v)); }
          const [ex, ey] = wall(v);
          via.set(hx, hy, from.z); to.set(ex, Math.max(worldTop, ey), from.z); viaOn = true;
        } else to.y = worldTop;
      }
    }
    if (bottleG.visible && bottleTip < 1.6) setStream(false); else setStream(flowing, from, to, bottleG.visible, bottleG.visible ? 0.014 : gunG.visible ? 0.02 : 0.024, t, viaOn ? via : null);

    /* SPLASHES where it lands; DRIPS down the outside once it runs over */
    if (flowing) for (let k = 0; k < 2; k++) spawn(to.x + (rnd() - 0.5) * 0.04, worldTop + 0.01, to.z + (rnd() - 0.5) * 0.04, (rnd() - 0.5) * 0.6, 0.5 + rnd() * 0.6, (rnd() - 0.5) * 0.6, false);
    const over = Math.max(0, f - cfg.pour.full);
    if (over > 0 && rnd() < 0.5) { const a = rnd() * 6.28, rr = radiusAt(S0.h) + 0.01; spawn(pivotG.position.x + Math.cos(a) * rr, pivotG.position.y + S0.h * cos, pivotG.position.z + Math.sin(a) * rr * 0.4 + 0.1, 0, -0.1, 0, true); }
    let n = 0;
    for (const d of dp) {
      if (d.life <= 0) continue;
      d.life -= dt;
      if (d.wall) { d.y -= 0.6 * dt; if (d.y < 0.05) d.life = 0; }
      else { d.vy -= 5 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < worldTop - 0.02 && d.vy < 0) d.life = 0; }
      if (d.life <= 0) continue;
      s3.setScalar(d.wall ? 1.2 : 0.6 + d.life); drops.setMatrixAt(n++, m4.compose(v3.set(d.x, d.y, d.z), q4, s3));
    }
    drops.count = n; drops.instanceMatrix.needsUpdate = true;
    spill.scale.setScalar(over > 0 ? 0.25 + over * 2 : 0.001);
    spill.position.set(pivotG.position.x, 0.045, pivotG.position.z + 0.05);

    /* THE TRAY: a new drink slides from under the tap onto its spot */
    const tn = o.tray ? o.tray.length : 0; tray.visible = o.round !== false; topMat.userData.u.uTrayOn.value = tray.visible ? 1 : 0;   // the bar tray is there for a round. A single glass goes straight over

    mini.forEach((m, i) => {
      const d = o.tray && o.tray[i];
      m.g.visible = !!d; slotRing[i].material.opacity = d ? 0.15 : 0.35 + Math.sin(t * 4 + i) * 0.25;
      slotRing[i].visible = i < (o.traySize || 3);
      if (!d) { m.t0 = -1; m.id = null; return; }
      if (m.id !== d) {
        m.g.clear(); m.g.add(miniOf(cfg.drinks[d] || d === 'empties' ? d : 'lager').clone()); m.id = d;
      }
      if (i >= trayN && m.t0 < 0) { m.t0 = t; tray.worldToLocal(m.from.copy(pivotG.position)); }
      const k = m.t0 < 0 ? 1 : Math.min(1, (t - m.t0) / 0.45), e = 1 - (1 - k) * (1 - k);
      const [sx, sz] = SLOTS[i];
      m.g.position.set(m.from.x + (sx - m.from.x) * e, 0.04 + Math.sin(k * Math.PI) * 0.25, m.from.z + (sz - m.from.z) * e);
      if (k >= 1) m.t0 = -2;
    });
    trayN = tn;

    putGuests(o.guests, t, dt);
    pivotG.updateMatrixWorld(true);
    caustic.show(pivotG.position, S0.stem ? 0.16 : S0.r0 || 0.2, liquid.visible ? liquidMat.color : null, f, wave, t);
    camera.position.x = 0.15 + Math.sin(t * 0.7) * 0.02; camera.position.y = camY + Math.sin(t * 1.1) * 0.01;
    camera.lookAt(0.15, lookY, -0.1);
  }
  /* the spilled puddle on the bar top */
  const spill = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshStandardMaterial({ color: 0xf2c14e, transparent: true, opacity: 0.5, roughness: 0.1 }));
  spill.rotation.x = -Math.PI / 2; spill.scale.setScalar(0.001); scene.add(spill);
  const caustic = throwLight(); scene.add(caustic.mesh);
  let camY = 2.05, lookY = 0.78;
  /* the picker panel covers part of the screen: `free` is the share left ([x0, y0, x1, y1], 0 to 1), and the
     glass is framed in the middle of it */
  let free = [0, 0, 1, 1], lastAspect = 1;
  function frame(f) { if (!(f[3] - f[1] > 0.12 && f[2] - f[0] > 0.2)) return; if (f.join() === free.join()) return; free = f.slice(); resize(lastAspect); }
  function resize(aspect) {
    lastAspect = aspect;
    camera.aspect = aspect;
    /* the glass and what pours it (a tap, a bottle), bar top to handle, fitted in the free part of the screen:
       stand back until it fits, then slide the picture so it sits in the middle of that part */
    camera.fov = aspect < 0.8 ? 54 : 38;
    const fw = Math.max(0.3, free[2] - free[0]), fh = Math.max(0.2, free[3] - free[1]), T = Math.tan(camera.fov * Math.PI / 360);
    const d = Math.min(9.5, Math.max(3.3, 2.35 / (2 * T * fh * 0.94), 1.7 / (2 * T * aspect * fw * 0.94)));
    lookY = 1.0; camY = lookY + d * 0.36; camera.position.z = -0.1 + d * 0.93;
    const W = 1000 * aspect, H = 1000;
    camera.setViewOffset(W, H, (0.5 - (free[0] + free[2]) / 2) * W, (0.5 - (free[1] + free[3]) / 2) * H, W, H);
    camera.updateProjectionMatrix();
  }
  if (env) shine(scene, env, 1);

  /* ---------------------------------------------------------------- READY BEFORE IT IS SEEN (ready.js)
     Everything above is made, its shaders built and its shapes sent to the card, a little at a time while the home or the room is on screen. The
     camera does not come down here until that is done (`ready`), so the first pour of a visit comes up like every other. */
  const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.1, 6), streamMat), twoPlanes = new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.01), new THREE.MeshBasicMaterial({ clippingPlanes: [foamTop, foamBottom] })); unseen.add(probe, twoPlanes);
  let all = false, menu = '';
  /* `drinks` is what the pub can pour tonight, with whatever else may stand on the tray */
  function* prep(w, drinks) {
    for (const kind in shape) { glassFor(kind); yield; }
    yield* stuff(drinks);
    if (folk) for (const m of folk.all()) { m.visible = false; yield; }
    for (const o of w.kinds(scene)) { w.build(o, camera, scene); yield; }
    /* A SHADER KNOWS HOW MANY PLANES CUT IT, and three.js goes by the last thing drawn. So something small with one plane is drawn and the drink's are asked
       for, then with two for the head of foam */
    const pint = glassFor('pint'); w.draw(scene, camera, [pint.bubbles]); w.build(pint.liquid, camera, scene); yield;
    w.draw(scene, camera, [twoPlanes]); w.build(pint.foam, camera, scene); yield;
    yield* w.made();
    /* to the card: one of each kind of paint a frame, then the rest of the shapes in handfuls */
    const first = w.kinds(scene, true), rest = w.drawables(scene).filter(o => !first.includes(o));
    for (const o of first) { w.draw(scene, camera, [o]); yield; }
    for (let i = 0; i < rest.length; i += 6) { w.draw(scene, camera, rest.slice(i, i + 6)); yield; }
    for (const q of [...glasses.values(), ...bottles.values(), ...minis.values()]) q.sent = true;
    all = true;
  }
  function* stuff(drinks) {
    for (const d of drinks) { const D = cfg.drinks[d]; if (!D) continue; const kind = D.kind === 'food' ? '' : glassOf(D);
      if (kind && kind !== 'pint' && !D.recipe) { bottleOf(d, false); yield; }
      miniOf(d); yield; }
    miniOf('empties'); yield;
    if (drinks.some(d => (cfg.drinks[d] || {}).recipe)) for (const i in cfg.ingredients) if (!cfg.ingredients[i].gun) { bottleOf(i, true); yield; }
  }
  /* the menu changed: the new bottles and the new things for the tray */
  function* more(w, drinks) {
    yield* stuff(drinks);
    for (const q of [...bottles.values(), ...minis.values()]) if (!q.sent) { const L = w.drawables(q.group || q); w.draw(scene, camera, L); q.sent = true; yield; }
  }
  /* WHO WILL SIT ACROSS FROM YOU: what each guest in the room is made of, made before you are pouring for them. A new face used to be made in the frame
     that showed it */
  function* meet(k, jobs) {
    const sheets = new Set(); for (const [q, s, c] of jobs) { if (!q.has(s, c)) { q.make(s, null); yield; q.make(null, c); yield; } sheets.add(q); }
    for (const q of sheets) { q.send(); renderer.initTexture(q.sheet); yield; renderer.initTexture(q.paint.t); yield; }
    known.set(k, true);
  }
  function expect(w, list) {
    if (!folk || !all) return;
    for (const g of list) { const k = whoIs(g); if (known.has(k)) continue; if (known.size > 400) known.clear(); known.set(k, false);
      const jobs = []; folk.ahead('sit', g.look, { shirt: g.shirt, ...g.wear }, (...j) => jobs.push(j)); w.add('guest', meet(k, jobs), k); }
  }
  /* what there is to get ready, said every frame and mostly nothing */
  function plan(w, drinks, guests) { const k = drinks.join(); if (k !== menu) { const first = !menu; menu = k; w.add('pour', first ? prep(w, drinks) : more(w, drinks), first ? 'all' : k); } expect(w, guests); }
  /* may the camera come down: all of it made, and whoever sits across the bar too */
  const ready = (w, guests) => { expect(w, guests); let ok = all; if (!all) w.first('all'); if (all && folk) for (const g of guests) if (known.get(whoIs(g)) !== true) { w.first(whoIs(g)); ok = false; } return ok; };
  return { scene, camera, setStation, setHour, update, resize, setShelf, frame, plan, ready, set: () => all };
}

/* THE BAR TOP AS IT IS UP CLOSE: boards with their joints, the grain in big pixels, a little sunk with the years, rings where glasses have stood, and
   the shade of the mat and the round tray on it. A top of stone or metal has no boards (`uWood` 0) */
function boarded(mat) {
  const u = mat.userData.u = { uWood: { value: 1 }, uTrayOn: { value: 1 } }; mat.userData.relief = true;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = after(after(sh.vertexShader, '#include <common>', 'varying vec3 vP;'), '#include <begin_vertex>', 'vP = position + vec3(0.0, 0.0, 0.2);');
    let f = after(sh.fragmentShader, '#include <common>', HASH2 + `varying vec3 vP; uniform float uWood, uTrayOn; vec2 sl;
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }`);
    f = after(f, '#include <color_fragment>', `
      { vec2 p = vP.xz; float row = floor(p.y / 0.3 + 0.5), y = p.y / 0.3 + 0.5 - row, len = 2.3, x = p.x + h21(vec2(row, 3.0)) * len, col = floor(x / len), j = min(min(y, 1.0 - y) * 0.3, min(fract(x / len), 1.0 - fract(x / len)) * len);
        vec2 q = floor(p * 80.0) / 80.0; float tone = h21(vec2(row, col)), g = vn(vec2(q.x * 2.2 + tone * 40.0 + 0.35 * sin(q.y * 21.0), q.y * 46.0)), fine = h21(q * 80.0);
        float wood = (0.72 + 0.4 * tone) * (0.68 + 0.5 * floor(g * 5.0) / 5.0 + 0.07 * fine) * (1.0 - 0.7 * (1.0 - smoothstep(0.003, 0.009, j)));
        diffuseColor.rgb *= mix(1.0, wood * 1.25, uWood);
        sl = uWood * vec2((vn(p * vec2(3.0, 40.0)) - 0.5) * 0.05, (vn(p * vec2(3.0, 46.0)) - 0.5) * 0.22 + (0.5 - y) * 0.05 + (y < 0.03 ? 0.5 : y > 0.97 ? -0.5 : 0.0)) + 0.035 * vec2(cos(p.x * 7.0 + 2.0 * sin(p.y * 4.0)), cos(p.y * 8.0 + 2.0 * sin(p.x * 3.0)));
        for (int i = 0; i < 5; i++) { vec2 c = i == 0 ? vec2(-1.28, 0.55) : i == 1 ? vec2(-1.16, 0.66) : i == 2 ? vec2(1.62, 0.15) : i == 3 ? vec2(0.32, 0.86) : vec2(-1.7, 0.0), r = p - c; float d = length(r), R = 0.13 + 0.012 * float(i), k = (1.0 - smoothstep(0.004, 0.016, abs(d - R))) * (0.55 + 0.45 * sin(atan(r.y, r.x) * 1.5 + float(i) * 2.0)); sl += r / max(d, 0.001) * sign(d - R) * k * 0.5; diffuseColor.rgb *= 1.0 - 0.45 * k; }
        vec2 e = max(vec2(0.0), abs(p - vec2(0.0, 0.03)) - vec2(0.95, 0.53)); float sd = 0.6 * exp(-length(e) * 13.0) + uTrayOn * 0.6 * exp(-max(0.0, length(p - vec2(0.95, 0.42)) - 0.5) * 13.0);
        diffuseColor.rgb *= 1.0 - min(0.8, sd); }`);
    if (!isLite()) { f = after(f, '#include <roughnessmap_fragment>', 'roughnessFactor = clamp(roughnessFactor + 0.35 * (vn(vP.xz * 5.0) - 0.4), 0.2, 1.0);');
      f = after(f, '#include <clearcoat_normal_fragment_maps>', 'normal = normalize(normal + mat3(viewMatrix) * vec3(sl.x, 0.0, sl.y));\n#ifdef USE_CLEARCOAT\nclearcoatNormal = normalize(clearcoatNormal + mat3(viewMatrix) * vec3(sl.x, 0.0, sl.y) * 0.4);\n#endif'); }
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'boards' + isLite();
  return mat;
}

/* THE LIGHT THROUGH THE GLASS. The back bar's lamps stand behind the drink, so what comes through it lands on the counter toward you: a bright web in the
   drink's own colour that draws together to a point and spreads again, and moves as the drink does. Under the glass, its shade. Nothing is worked out ray by
   ray: it is the shape such light has, drawn on one flat piece. A dark stout lets little through. */
function throwLight() {
  const u = { uCol: { value: new THREE.Color(1, 1, 1) }, uK: { value: 0 }, uT: { value: 0 }, uR: { value: 0.2 }, uWave: { value: 0 } }, W = 0.95;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, W * 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, uniforms: u,
    vertexShader: `varying vec2 vQ; void main() { vQ = position.xy * vec2(1.0, -1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 vQ; uniform vec3 uCol; uniform float uK, uT, uR, uWave;
      float web(vec2 p, float t) { float a = 0.0; for (int i = 0; i < 3; i++) { float f = float(i); p += 0.22 * vec2(sin(p.y * 2.3 + t + f * 1.7), cos(p.x * 2.1 - t * 0.8 + f * 2.3)); a = max(a, pow(1.0 - abs(sin(p.x * 2.6 + p.y * (1.1 + f * 0.6) + f * 1.9)), 3.0)); } return a * a; }
      void main() {
        const vec2 D = vec2(0.17, 0.985); float d = length(vQ), u = dot(vQ, D) - uR * 0.7, v = dot(vQ, vec2(D.y, -D.x)), n = u / uR;
        float shade = 0.6 * exp(-max(0.0, d - uR) * 16.0);
        /* how wide the light is at u: it closes to a point one glass away and opens again */
        float w = uR * (0.24 + 0.95 * abs(1.0 - n / 1.6)), in1 = 1.0 - smoothstep(0.55, 1.05, abs(v) / w), on = smoothstep(0.0, 0.25, n) * (1.0 - smoothstep(2.0, 3.9, n)) * smoothstep(uR * 0.98, uR * 1.08, d);
        float rim = exp(-pow((abs(v) - w * 0.86) / (0.014 + 0.03 * abs(1.0 - n / 1.6)), 2.0)), hot = exp(-pow((n - 1.6) / 0.42, 2.0)) * exp(-pow(v / (uR * 0.16), 2.0));
        float a = on * (in1 * (0.16 + 0.8 * web(vec2(v, u) / uR * (1.9 + uWave * 0.5), uT * (0.6 + uWave * 1.6))) / (0.45 + w / uR) + rim * 0.4 + hot * 0.45) * 0.85 * uK;
        gl_FragColor = vec4(uCol * a, shade * (1.0 - min(1.0, a)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  mesh.rotation.x = -Math.PI / 2; mesh.renderOrder = 1; const hsl = new THREE.Color();
  return { mesh, show(at, r, col, f, wave, t) {
    mesh.position.set(at.x, 0.0465, at.z); u.uR.value = r; u.uT.value = t; u.uWave.value = wave;
    hsl.copy(col || hsl.set(0xffffff)); const hi = Math.max(hsl.r, hsl.g, hsl.b); u.uCol.value.setRGB(0.12 + hsl.r / hi, 0.1 + hsl.g / hi * 0.9, 0.06 + hsl.b / hi * 0.8);
    u.uK.value = col ? 0.25 + Math.min(1, f * 1.3) * 0.75 * Math.min(1, hi * 1.6) : 0.22;
  } };
}
