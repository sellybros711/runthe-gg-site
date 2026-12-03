/* Run The Pub: the pour, up close, from the bartender's eyes.
 *
 * When the bartender steps up to a tap or the speed rail, the camera leaves
 * the room and drops into this little set: the bar top in front of you, the
 * glass under the spout, your hand on the tap handle (or the bottle), the
 * back bar's lights soft behind. Hold and the handle pulls, the stream runs
 * and the glass fills with its head of foam. The green rings on the glass
 * are the band: let go between them. Past the top it runs down the side.
 *
 * Drawing only: the fill is the sim's (S.player.fill). This file is handed
 * the bar top's colour and the drinks; it imports nothing from the game. */
import * as THREE from '/assets/vendor/three-0.180.0/three.module.min.js';
import { glow } from './room.js?v=10';
import { studio, chrome as chromeOf, lacquer, handleGeometry, shine } from './look.js?v=2';
import { createPeople } from './people.js?v=6';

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

  scene.add(new THREE.HemisphereLight(0x9a7a68, 0x1a100c, 0.7));
  const key = new THREE.SpotLight(0xffc48a, 30, 10, 0.7, 0.6, 1.2);
  key.position.set(0.6, 3.4, 1.4); key.target.position.set(0, 0.6, -0.2); scene.add(key, key.target);
  const rim = new THREE.PointLight(0xff5a9a, 4, 6, 1.5); rim.position.set(-1.6, 1.6, -2.4); scene.add(rim);

  /* the bar top, and the back bar out of focus behind it */
  const topMat = lacquer({ color: 0x3a1f12, roughness: 0.45, metalness: 0.1 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(6, 0.12, 2.4), topMat); top.position.set(0, -0.06, 0.2); scene.add(top);
  const drip = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.04, 0.8), new THREE.MeshStandardMaterial({ color: 0x8a9298, metalness: 0.95, roughness: 0.22 })); drip.position.set(0, 0.02, 0); scene.add(drip);
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ color: 0x2a1812, roughness: 1 })); backWall.position.set(0, 2, -4.5); scene.add(backWall);
  const bokehCols = [0xff5a9a, 0xffb060, 0xffe0a8, 0x5ad6ff, 0xffb060, 0xff8a3d];
  for (let i = 0; i < 22; i++) {
    const g = glow(bokehCols[i % bokehCols.length], 0.4 + (i * 37 % 7) * 0.08, 0.35 + (i % 3) * 0.1);
    g.position.set(-4 + (i * 53 % 80) / 10, 0.9 + (i * 29 % 25) / 10, -3.6 - (i % 4) * 0.2); scene.add(g);
  }
  for (let i = 0; i < 14; i++) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.55, 20), new THREE.MeshPhysicalMaterial({ color: [0x3f7a3a, 0x7a3a22, 0xc9a24a, 0x2b4a7a, 0xd8d0c0][i % 5], roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.7 }));
    b.position.set(-3 + i * 0.45, 1.25, -3.2); scene.add(b);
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
  /* your hand on the handle */
  /* skin with a soft sheen, so it reads as skin under the warm key light and not as painted plastic */
  const skin = new THREE.MeshPhysicalMaterial({ color: 0xd9a27c, roughness: 0.55, sheen: 0.6, sheenColor: 0xffc9a8, sheenRoughness: 0.5, clearcoat: 0.08 });
  const hand = new THREE.Group(); scene.add(hand);
  /* A HAND, rounded like the people's: a palm, four fingers curled round what it holds, a thumb, a wrist and
     a rolled-up shirt sleeve. `grip` is the radius the fingers wrap; the hand opens along -x. */
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.9 });   // a black bar shirt, rolled up
  const cap = (r, len) => new THREE.CapsuleGeometry(r, len, 3, 10);
  function makeHand(grip) {
    const g = new THREE.Group();
    /* the palm: a rounded slab that runs on into the back of the hand and the wrist, no seams */
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), skin); palm.scale.set(1.05, 0.95, 0.5); g.add(palm);
    const back = new THREE.Mesh(new THREE.SphereGeometry(0.08, 18, 12), skin); back.scale.set(1.2, 0.9, 0.55); back.position.set(0.06, -0.005, 0); g.add(back);
    const LEN = [0.042, 0.05, 0.047, 0.036];               // index, middle, ring, little: the middle the longest
    for (let i = 0; i < 4; i++) {
      /* each finger: three tapering segments with a knuckle between, curling round the grip */
      const f = new THREE.Group(); f.position.set(-0.085, 0.066 - i * 0.044, 0.012); f.rotation.y = 0.1; g.add(f);
      const r0 = 0.021 - i * 0.0015, L = LEN[i];
      let at = f;
      for (let k = 0; k < 3; k++) {
        const j = new THREE.Group(); j.position.x = k ? -L * (1 - k * 0.18) : 0; if (k) j.rotation.y = -(0.55 + grip * 4.5); at.add(j);
        const seg = new THREE.Mesh(cap(r0 * (1 - k * 0.12), L * (1 - (k + 1) * 0.18)), skin); seg.rotation.z = Math.PI / 2; seg.position.x = -L * (1 - (k + 1) * 0.18) / 2; j.add(seg);
        at = j;
      }
    }
    /* the thumb: a fleshy base out of the palm and two segments across the front */
    const tb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), skin); tb.scale.set(1.3, 0.8, 0.8); tb.position.set(-0.01, 0.075, -0.03); g.add(tb);
    const th = new THREE.Group(); th.position.set(-0.04, 0.095, -0.04); th.rotation.set(0.5, 0.25, 0.7); g.add(th);
    const t1 = new THREE.Mesh(cap(0.022, 0.045), skin); t1.rotation.z = Math.PI / 2; t1.position.x = -0.03; th.add(t1);
    const t2g = new THREE.Group(); t2g.position.x = -0.06; t2g.rotation.y = -0.5 - grip * 3; th.add(t2g);
    const t2 = new THREE.Mesh(cap(0.019, 0.03), skin); t2.rotation.z = Math.PI / 2; t2.position.x = -0.022; t2g.add(t2);
    const wr = new THREE.Mesh(cap(0.055, 0.1), skin); wr.rotation.z = Math.PI / 2; wr.scale.set(1, 1, 0.8); wr.position.set(0.13, -0.005, 0); g.add(wr);
    const elbow = new THREE.Object3D(); elbow.position.set(0.17, -0.005, 0); g.add(elbow);
    return { g, elbow };
  }
  const tapHand = makeHand(0.02); hand.add(tapHand.g); tapHand.g.scale.setScalar(1.55);   // a hand about as wide as the pint, as a real one is
  /* the same hand closed round a bottle's neck, for a shot or the liquor of a mixed drink */
  const bottleHand = makeHand(0.07); hand.add(bottleHand.g); bottleHand.g.scale.setScalar(1.45); bottleHand.g.visible = false;
  /* the arm runs off down and to the right of the frame */
  tapHand.g.rotation.z = -0.35;

  /* YOUR ARMS, the way a pour looks from behind the bar (the owner, 2026-12-03, with photos: "your arms look
     crazy", then "the hands look like a bunch of geometric shapes"). Each forearm is one smooth shape, wrist to
     elbow, about as thick as a real one next to the pint, with a black shirt sleeve rolled up to just below the
     elbow. Your right arm comes in from the bottom right to the tap or the bottle, your left from the bottom left
     to the glass, so an arm never crosses the glass you are watching. */
  const lathe = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 24);
  /* along +y from the wrist (0) to the elbow (1): the wrist, the belly of the muscle, the elbow */
  const foreGeo = lathe([[0.09, -0.03], [0.095, 0], [0.1, 0.1], [0.12, 0.35], [0.14, 0.6], [0.142, 0.75], [0.135, 1], [0.0, 1.03]]);
  const sleeveGeo = lathe([[0.0, -0.01], [0.155, 0], [0.168, 0.05], [0.16, 0.1], [0.17, 1], [0.0, 1.01]]);
  const arms = [0, 1].map(() => {
    const fore = new THREE.Mesh(foreGeo, skin), sleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
    for (const m of [fore, sleeve]) { m.frustumCulled = false; scene.add(m); }
    return { fore, sleeve };
  });
  /* which way each forearm runs from the wrist, out of the frame toward you: the right one down and to the
     right, the left one down and to the left. A forearm is FORE long, at the set's scale (a pint is about 0.95). */
  const AWAY = [new THREE.Vector3(0.5, -0.5, 0.7).normalize(), new THREE.Vector3(-0.5, -0.45, 0.75).normalize()], FORE = 1.7;
  const ELBOW = [new THREE.Vector3(), new THREE.Vector3()];
  const hx = new THREE.Vector3(), hy = new THREE.Vector3(), hz = new THREE.Vector3(), ea = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), xAxis = new THREE.Vector3(1, 0, 0), dir = new THREE.Vector3(), mid = new THREE.Vector3();
  function seg(m, from, to, len0) {
    dir.subVectors(to, from); const len = dir.length();
    m.position.copy(from); m.quaternion.setFromUnitVectors(up, dir.normalize()); m.scale.set(1, len0 == null ? len : len0, 1);
  }
  function armTo(a, wrist, i, on) {
    a.fore.visible = a.sleeve.visible = on; if (!on) return;
    const el = ELBOW[i].copy(wrist).addScaledVector(AWAY[i], FORE);
    seg(a.fore, wrist, el);
    /* the rolled sleeve covers the far half of the forearm, on to the elbow and past it */
    mid.copy(wrist).lerp(el, 0.55); seg(a.sleeve, mid, el, mid.distanceTo(el) + 0.6);
  }

  /* WHO YOU ARE POURING FOR (the owner, 2026-12-03: "you can only see an arm"). The guests waiting at the
     bar sit across it from you, at their size in this set: the one this drink is for in front, the next
     ones along the bar. Drawn with the room's own people (people.js), so they look the same up close. */
  const GK = 1.7, crowd = new THREE.Group(); crowd.scale.setScalar(GK); crowd.position.y = -1.15 * GK; scene.add(crowd);
  const folk = C ? createPeople(THREE, crowd, { W: x => x, Zof: y => y, C, MAXF: 4 }) : null;
  const SPOTS = [[-1.05, -2.3], [1.75, -2.6], [-2.6, -2.9]];
  function putGuests(list, t, dt) {
    if (!folk) return;
    folk.begin();
    (list || []).slice(0, SPOTS.length).forEach((g, i) => {
      const [x, z] = SPOTS[i];
      folk.put('g' + g.id, x / GK, z / GK, Math.atan2(-x, -z) * 0.5, g.cheer ? 'cheer' : 'sit', t + g.id, g.sway || 0, g.look, { shirt: g.shirt, talk: !g.cheer && i === 0 }, dt);
    });
    folk.end();
  }

  /* THE BOTTLE, for a shot: tipped over the glass while you hold */
  const bottleG = new THREE.Group(); scene.add(bottleG);
  /* one turned shape: the base, the body, the shoulder rounding in to a long neck and its lip */
  const bottleGeo = new THREE.LatheGeometry([[0, -0.31], [0.125, -0.31], [0.135, -0.29], [0.135, 0.12], [0.125, 0.2], [0.09, 0.27], [0.05, 0.32], [0.042, 0.4], [0.042, 0.49], [0.05, 0.5], [0.05, 0.53], [0, 0.53]].map(([r, y]) => new THREE.Vector2(r, y)), 32);
  const bottle = new THREE.Mesh(bottleGeo, new THREE.MeshPhysicalMaterial({ color: 0x8a4a1a, roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.88 }));
  const neck = new THREE.Object3D();
  const pourer = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.028, 0.12, 12), chrome); pourer.position.y = 0.58;
  const bl = new THREE.Mesh(new THREE.CylinderGeometry(0.137, 0.137, 0.22, 24, 1, true, -0.9, 1.8), new THREE.MeshStandardMaterial({ color: 0xf0e4c8, roughness: 0.8 })); bl.position.set(0, -0.06, 0);
  bottle.add(neck, pourer, bl); bottleG.add(bottle);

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
  const liquidMat = new THREE.MeshPhysicalMaterial({ color: 0xf2c14e, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.92, emissive: 0x5a2c00, emissiveIntensity: 0.35, clippingPlanes: [levelPlane], side: THREE.DoubleSide });
  const foamMat = new THREE.MeshStandardMaterial({ color: 0xfff6e6, roughness: 0.85, clippingPlanes: [foamTop, foamBottom], side: THREE.DoubleSide });
  const surfMat = new THREE.MeshStandardMaterial({ color: 0xf6d27a, roughness: 0.25, transparent: true, opacity: 0.95, emissive: 0x3a2400, emissiveIntensity: 0.25, side: THREE.DoubleSide });
  const streamMat = new THREE.MeshPhysicalMaterial({ color: 0xf2c14e, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.9, emissive: 0x7a3a00, emissiveIntensity: 0.45 });
  const bubbleMat = new THREE.MeshBasicMaterial({ color: 0xfff8e0, transparent: true, opacity: 0.55, clippingPlanes: [levelPlane] });
  const dropMat = new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.1, transparent: true, opacity: 0.9 });
  const iceMat = new THREE.MeshPhysicalMaterial({ color: 0xeef8ff, roughness: 0.1, transparent: true, opacity: 0.5, clearcoat: 1, depthWrite: false });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x5fd38a }), overMat = new THREE.MeshBasicMaterial({ color: 0xff5a5a, transparent: true, opacity: 0.6 });
  const shape = { pint: { h: 0.95, r0: 0.2, r1: 0.27 }, shot: { h: 0.42, r0: 0.14, r1: 0.17 }, highball: { h: 1.0, r0: 0.19, r1: 0.21 } };
  const pivotG = new THREE.Group(); scene.add(pivotG);           // the glass's foot: it tilts about here
  const glassG = new THREE.Group(); pivotG.add(glassG);
  /* YOUR OTHER HAND holds the pint up under the spout, fingers round the glass, the sleeve running off to the right */
  const gHand = new THREE.Group(); pivotG.add(gHand);
  /* the palm against the glass's side, fingers wrapped round the front of it */
  const glassHand = makeHand(0.06); glassHand.g.rotation.set(0, -Math.PI / 2 + 0.3, Math.PI / 2); glassHand.g.scale.setScalar(1.5); gHand.add(glassHand.g);
  gHand.scale.x = -1;   // the left hand: the right one, mirrored
  const gSleeve = glassHand.g;
  let curGreen = false, cur = null, kindNow = 'pint', mixed = false, rings = [], liquid = null, foam = null, bubbles = null, S0 = shape.pint;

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
  const SLOTS = [[-0.24, 0.12], [0.24, 0.12], [0, -0.22]];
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
  };
  function miniDrink(id) {
    const g = new THREE.Group(), D = cfg.drinks[id];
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
    const kind = empty ? 'pint' : D.kind === 'shot' ? 'shot' : D.kind === 'mixed' ? 'highball' : 'pint', S = SHAPES[kind];
    const glass = new THREE.Mesh(turn(S.glass), miniGlass); glass.renderOrder = 2; g.add(glass);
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
    if (kind === 'shot') { const top = new THREE.Mesh(new THREE.CircleGeometry(S.r1, 20), new THREE.MeshStandardMaterial({ color: col.clone().lerp(new THREE.Color(0xffffff), 0.2), roughness: 0.1 })); top.rotation.x = -Math.PI / 2; top.position.y = S.top; g.add(top); }
    return g;
  }
  const mini = SLOTS.map(([x, z]) => {
    const g = new THREE.Group(); g.position.set(x, 0.04, z); g.scale.setScalar(1.05);
    g.visible = false; tray.add(g); return { g, id: null, t0: -1, from: new THREE.Vector3() };
  });
  let trayN = 0;

  function makeGlass(kind) {
    while (glassG.children.length) { const c = glassG.children[0]; glassG.remove(c); if (c.geometry && c.geometry !== surfGeo) c.geometry.dispose(); }
    const s = S0 = shape[kind]; kindNow = kind;
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(s.r1, s.r0, s.h, 48, 1, true), glassMat); wall.position.y = s.h / 2;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(s.r0, s.r0, 0.05, 32), glassMat); base.position.y = 0.025;
    liquid = new THREE.Mesh(new THREE.CylinderGeometry(s.r1 * 0.94, s.r0 * 0.94, s.h * 0.96, 32), liquidMat); liquid.position.y = 0.03 + s.h * 0.48;
    foam = new THREE.Mesh(new THREE.CylinderGeometry(s.r1 * 0.95, s.r0 * 0.95, s.h * 0.96, 32), foamMat); foam.position.y = liquid.position.y;
    glassG.add(liquid, foam, wall, base);
    if (kind === 'highball') for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), iceMat); c.position.set(Math.sin(i * 2.3) * 0.07, 0.15 + i * 0.17, Math.cos(i * 2.3) * 0.07); c.rotation.set(i, i * 0.7, 0); glassG.add(c); }
    bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(kind === 'shot' ? 0.006 : 0.011, 6, 4), bubbleMat, 36); bubbles.frustumCulled = false;
    bubbles.userData.b = Array.from({ length: 36 }, (_, i) => ({ x: 0, y: (i / 36) * s.h, z: 0, v: 0.18 + rnd() * 0.3, a: rnd() * 6.28, r: rnd() }));
    glassG.add(bubbles);
    rings = [];
    for (const m of [ringMat, ringMat, overMat]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.008 / s.r1, 6, 40), m); ring.rotation.x = Math.PI / 2; glassG.add(ring); rings.push(ring); }
  }
  const usable = () => S0.h * 0.92 - 0.04;
  const part = (k) => Math.min(k, cfg.pour.over) / cfg.pour.over * (cfg.pour.over / 1.02);
  const radiusAt = (h) => S0.r0 + (S0.r1 - S0.r0) * Math.max(0, Math.min(1, h / S0.h));

  function setStation(drink, barTopCol, green) {
    const D = cfg.drinks[drink], kind = D.kind === 'shot' ? 'shot' : D.kind === 'mixed' ? 'highball' : 'pint';
    mixed = D.kind === 'mixed';
    if (cur !== drink || green !== curGreen) {
      makeGlass(kind); cur = drink; curGreen = !!green;
      /* St. Patrick's Day: the beer runs green */
      const col = green && D.kind === 'beer' ? '#4fc23a' : D.color;
      liquidMat.color.set(col); streamMat.color.set(mixed ? D.liquor : col); dropMat.color.set(col);
      surfMat.color.set(col).lerp(new THREE.Color(0xffffff), 0.15);
      handleMat.color.set(D.color);
      const g = labelCan.getContext('2d'); g.clearRect(0, 0, 64, 256); g.fillStyle = '#1a110e'; g.fillRect(4, 4, 56, 248);
      g.save(); g.translate(32, 128); g.rotate(-Math.PI / 2); g.fillStyle = '#fff3df'; g.font = '900 34px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(D.name.toUpperCase(), 0, 0); g.restore();
      labelTex.needsUpdate = true;
    }
    /* the bar top in its style: [colour, metal]; metal is kept soft, there is nothing up close for it to reflect */
    if (barTopCol != null) { topMat.color.setHex(barTopCol[0]).multiplyScalar(0.75); topMat.metalness = barTopCol[1] * 0.35; topMat.roughness = 0.5 - barTopCol[1] * 0.15; }
    const shot = kind !== 'pint';
    tap.visible = !shot; bottleG.visible = shot; gunG.visible = false;
    if (mixed) bottle.material.color.set(D.liquor); else bottle.material.color.set(0x8a4a1a);
    pivotG.position.set(shot ? 0.05 : 0, 0.04, shot ? 0.15 : -0.1);
    gHand.visible = !shot;
    tilt = kind === 'pint' ? TILT0 : 0; wave = 0; slosh = 0; lastFill = 0; shown = 0;
  }

  /* the state of the moving parts, smoothed frame to frame */
  const TILT0 = 0.72, NOZ = { x: 0, y: 1.26, z: -0.1 };             // the starting tip, and the nozzle's mouth
  let tilt = 0, tiltV = 0, slosh = 0, wave = 0, shown = 0, lastFill = 0, fillT = 0, bottleTip = 0.7, pull = 0, lastT = 0;
  const colA = new THREE.Color(), colB = new THREE.Color(), wp = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3(), via = new THREE.Vector3();
  let viaOn = false;

  function update(o) {
    const { fill, pouring, t, endFill, stage, f0, rate } = o;
    const dt = Math.min(0.05, Math.max(0.001, t - lastT || 0.016)); lastT = t;
    const D = cur ? cfg.drinks[cur] : null;
    /* SMOOTH THE FILL: the sim moves in ticks; between them, carry on at the pour's rate */
    if (fill !== lastFill) { lastFill = fill; fillT = t; }
    const ahead = pouring ? Math.min((t - fillT) * (rate || 0), (rate || 0) * 0.12) : 0;
    const target = endFill != null ? endFill : fill + ahead;
    shown += (target - shown) * Math.min(1, dt * (pouring ? 30 : 10));
    if (!pouring && endFill == null && fill === 0) shown = 0;
    const f = Math.max(0, shown);
    const beer = D && D.kind === 'beer', foamy = beer || (mixed && stage);

    /* THE TILT, the way a bartender pours a draft: the pint is held up with its mouth just under the spout,
       tipped about 45 degrees toward the tap so the beer runs down the inside wall, and it comes upright as it
       fills (from a sixth full to two thirds) so the head builds on top. The glass turns about its foot, so the foot is
       placed each frame to keep the mouth under the nozzle. */
    const want = kindNow === 'pint' && endFill == null ? TILT0 * Math.max(0, Math.min(1, 1 - (f - 0.15) / 0.5)) : 0;
    const prev = tilt; tilt += (want - tilt) * Math.min(1, dt * 6); tiltV = (tilt - prev) / dt;
    pivotG.rotation.z = tilt;
    if (kindNow === 'pint') {
      const sn = Math.sin(tilt), cs = Math.cos(tilt), k = tilt / TILT0;
      const rimX = NOZ.x + 0.03 + 0.09 * k, rimY = NOZ.y - 0.13 - 0.06 * k;     // the mouth: just under the nozzle, a little toward your hand
      pivotG.position.set(rimX + S0.h * sn, rimY - S0.h * cs, NOZ.z);
      gHand.position.set(-(S0.r0 + (S0.r1 - S0.r0) * 0.35 + 0.03), S0.h * 0.35, 0.02);
      gSleeve.rotation.set(0.2, -0.35, Math.PI / 2 - 0.85 + tilt);                    // the left arm hangs down and off to the left, whatever the glass does
    }
    /* a liquid lags its glass: the surface sloshes against the turn, then settles */
    slosh += (-tiltV * 0.5 - slosh) * Math.min(1, dt * 3); slosh *= Math.pow(0.15, dt);

    /* THE LEVEL, along the glass; a mixed drink is the liquor's third, then the mixer's rest */
    let h, bandFrom = 0.04, bandSpan = usable();
    if (mixed) {
      const done = stage || endFill != null;
      const liq = 0.04 + part(done ? f0 : f) * usable() * 0.3;
      h = done ? liq + part(f) * usable() * 0.7 : liq;
      bandFrom = done ? liq : 0.04; bandSpan = usable() * (done ? 0.7 : 0.3);
      colA.set(D.liquor); colB.set(D.color);
      liquidMat.color.copy(colA).lerp(colB, done ? Math.min(1, f * 1.1) : 0);
      surfMat.color.copy(liquidMat.color).lerp(new THREE.Color(0xffffff), 0.15);
      streamMat.color.set(done ? D.color : D.liquor);
      gunG.visible = !!done; bottleG.visible = !done;
    } else h = 0.04 + part(f) * usable();
    rings.forEach((r, i) => { const y = Math.min(S0.h - 0.01, bandFrom + part([cfg.pour.good, cfg.pour.full, cfg.pour.over][i]) * bandSpan); r.position.y = y; const R = radiusAt(y) + 0.012; r.scale.set(R, R, 1); });
    const inBand = f >= cfg.pour.good && f <= cfg.pour.full;
    ringMat.color.set(inBand ? 0xb8ffcf : 0x5fd38a);

    /* THE PLANES: the liquid's flat top in the world, and the head of foam on a beer */
    const head = beer ? Math.min(0.12, f * 0.15) + (pouring ? 0.025 : 0) : mixed && stage ? 0.012 : 0;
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
      const on = (beer || mixed) && f > 0.05;
      bubbles.visible = on;
      if (on) bubbles.userData.b.forEach((b, i) => {
        b.y += b.v * dt * (pouring ? 1.8 : 1); if (b.y > h) { b.y = 0.05; b.r = rnd(); b.a = rnd() * 6.28; }
        const rr = radiusAt(b.y) * 0.75 * Math.sqrt(b.r);
        b.x = Math.cos(b.a + b.y * 3) * rr; b.z = Math.sin(b.a + b.y * 3) * rr;
        bubbles.setMatrixAt(i, m4.makeTranslation(b.x, b.y, b.z));
      });
      bubbles.instanceMatrix.needsUpdate = true;
    }

    /* THE TAP HANDLE pulls toward you while you hold, and your hand goes with it */
    pull += ((pouring ? 0.55 : 0) - pull) * Math.min(1, dt * 14);
    pivot.rotation.x = pull;
    const hp = new THREE.Vector3(0.1, 0.5, 0.02); pivot.localToWorld(hp);
    hand.position.copy(hp); hand.rotation.set(pivot.rotation.x, 0, 0);
    /* THE BOTTLE tips over smoothly; the soda gun sits over the glass */
    if (bottleG.visible) {
      bottleTip += ((pouring ? 2.05 : 0.6) - bottleTip) * Math.min(1, dt * 7);
      bottle.rotation.z = bottleTip;
      /* to the right of the glass, tipping left over it, so your right arm stays off to the right */
      bottleG.position.set(mixed ? 0.5 : 0.52, mixed ? 1.2 : 0.95, mixed ? 0.15 : 0.12);
      /* the hand closed round the bottle from above: the knuckles along it, the palm against it, the wrist toward you */
      bottle.updateMatrixWorld(true);
      hz.set(0.8, -0.4, 0.45).normalize(); hy.set(0, -1, 0); hx.crossVectors(hy, hz);
      bottle.localToWorld(hand.position.copy(hz).multiplyScalar(0.2).setY(-0.02));
      hand.quaternion.setFromRotationMatrix(m4.makeBasis(hx, hy, hz)).premultiply(bottle.getWorldQuaternion(q4));
      hand.rotation.setFromQuaternion(hand.quaternion);
    }
    if (gunG.visible) {
      gunG.position.set(pivotG.position.x + 0.02, 1.25 + (pouring ? -0.04 : 0), pivotG.position.z);
      hand.position.set(gunG.position.x + 0.12, gunG.position.y + 0.05, gunG.position.z + 0.1); hand.quaternion.setFromUnitVectors(xAxis, AWAY[0]);
    }

    /* THE STREAM: from the nozzle (or the pourer's lip) down to the surface */
    const flowing = pouring && f < cfg.pour.over;
    to.set(pivotG.position.x + Math.sin(-tilt) * h * 0.6 + (bottleG.visible ? 0.02 : 0), worldTop, pivotG.position.z);
    if (gunG.visible) from.set(gunG.position.x, gunG.position.y - 0.25, gunG.position.z);
    else if (bottleG.visible) { pourer.getWorldPosition(from); }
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
    const tn = o.tray ? o.tray.length : 0;
    mini.forEach((m, i) => {
      const d = o.tray && o.tray[i];
      m.g.visible = !!d; slotRing[i].material.opacity = d ? 0.15 : 0.35 + Math.sin(t * 4 + i) * 0.25;
      if (!d) { m.t0 = -1; m.id = null; return; }
      if (m.id !== d) {
        while (m.g.children.length) { const c = m.g.children[0]; m.g.remove(c); c.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
        m.g.add(miniDrink(cfg.drinks[d] || d === 'empties' ? d : 'lager')); m.id = d;
      }
      if (i >= trayN && m.t0 < 0) { m.t0 = t; tray.worldToLocal(m.from.copy(pivotG.position)); }
      const k = m.t0 < 0 ? 1 : Math.min(1, (t - m.t0) / 0.45), e = 1 - (1 - k) * (1 - k);
      const [sx, sz] = SLOTS[i];
      m.g.position.set(m.from.x + (sx - m.from.x) * e, 0.04 + Math.sin(k * Math.PI) * 0.25, m.from.z + (sz - m.from.z) * e);
      if (k >= 1) m.t0 = -2;
    });
    trayN = tn;

    putGuests(o.guests, t, dt);
    hand.updateMatrixWorld(true); pivotG.updateMatrixWorld(true);
    const onBottle = bottleG.visible; tapHand.g.visible = !onBottle; bottleHand.g.visible = onBottle;
    hand.updateMatrixWorld(true);
    armTo(arms[0], (onBottle ? bottleHand : tapHand).elbow.getWorldPosition(ea), 0, hand.visible);
    armTo(arms[1], glassHand.elbow.getWorldPosition(ea), 1, gHand.visible);
    camera.position.x = 0.3 + Math.sin(t * 0.7) * 0.02; camera.position.y = camY + Math.sin(t * 1.1) * 0.01;
    camera.lookAt(0.35, lookY, -0.2);
  }
  /* the spilled puddle on the bar top */
  const spill = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshStandardMaterial({ color: 0xf2c14e, transparent: true, opacity: 0.5, roughness: 0.1 }));
  spill.rotation.x = -Math.PI / 2; spill.scale.setScalar(0.001); scene.add(spill);
  let camY = 2.05, lookY = 0.78;
  function resize(aspect) {
    camera.aspect = aspect;
    /* the glass, the tap, your hand and the tray in frame: a tall phone stands further back */
    camera.fov = aspect < 0.8 ? 54 : 38;
    camera.position.z = aspect < 0.8 ? 3.6 : 3.7; camY = aspect < 0.8 ? 2.3 : 2.25; lookY = aspect < 0.8 ? 0.78 : 0.92;
    camera.updateProjectionMatrix();
  }
  if (env) shine(scene, env, 1);
  return { scene, camera, setStation, update, resize };
}
