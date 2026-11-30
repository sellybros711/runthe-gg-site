/* Run The Bar: the pour, up close, from the bartender's eyes.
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
import { glow } from './room.js?v=2';

export function createPov(cfg) {
  const scene = new THREE.Scene();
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
  const topMat = new THREE.MeshStandardMaterial({ color: 0x3a1f12, roughness: 0.5, metalness: 0.1 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(6, 0.12, 2.4), topMat); top.position.set(0, -0.06, 0.2); scene.add(top);
  const drip = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.04, 0.8), new THREE.MeshStandardMaterial({ color: 0x8a9298, metalness: 0.8, roughness: 0.35 })); drip.position.set(0, 0.02, 0); scene.add(drip);
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ color: 0x2a1812, roughness: 1 })); backWall.position.set(0, 2, -4.5); scene.add(backWall);
  const bokehCols = [0xff5a9a, 0xffb060, 0xffe0a8, 0x5ad6ff, 0xffb060, 0xff8a3d];
  for (let i = 0; i < 22; i++) {
    const g = glow(bokehCols[i % bokehCols.length], 0.4 + (i * 37 % 7) * 0.08, 0.35 + (i % 3) * 0.1);
    g.position.set(-4 + (i * 53 % 80) / 10, 0.9 + (i * 29 % 25) / 10, -3.6 - (i % 4) * 0.2); scene.add(g);
  }
  for (let i = 0; i < 14; i++) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.55, 8), new THREE.MeshStandardMaterial({ color: [0x3f7a3a, 0x7a3a22, 0xc9a24a, 0x2b4a7a, 0xd8d0c0][i % 5], roughness: 0.2, transparent: true, opacity: 0.6 }));
    b.position.set(-3 + i * 0.45, 1.25, -3.2); scene.add(b);
  }

  /* THE TAP: a chrome tower, a spout, a handle you pull toward you */
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd0d6da, metalness: 0.6, roughness: 0.25, emissive: 0x1a1a1a });
  const tap = new THREE.Group(); scene.add(tap);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 1.7, 16), chrome); tower.position.set(0, 0.85, -0.55); tap.add(tower);
  const spout = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.5), chrome); spout.position.set(0, 1.42, -0.32); tap.add(spout);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.14, 10), chrome); nozzle.position.set(0, 1.33, -0.1); tap.add(nozzle);
  const pivot = new THREE.Group(); pivot.position.set(0, 1.5, -0.4); tap.add(pivot);
  const handleMat = new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.4 });
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.62, 0.13), handleMat); handle.position.y = 0.33; pivot.add(handle);
  const labelCan = document.createElement('canvas'); labelCan.width = 64; labelCan.height = 256;
  const labelTex = new THREE.CanvasTexture(labelCan); labelTex.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.48), new THREE.MeshBasicMaterial({ map: labelTex, transparent: true })); label.position.set(0, 0.33, 0.068); pivot.add(label);
  /* your hand on the handle */
  const skin = new THREE.MeshStandardMaterial({ color: 0xe0b08a, roughness: 0.6 });
  const hand = new THREE.Group(); scene.add(hand);
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.17, 0.22), skin); hand.add(palm);
  const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.16), skin); thumb.position.set(-0.12, 0.02, 0.02); hand.add(thumb);
  const sleeve = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.24), new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.85 })); sleeve.position.set(0.62, -0.1, 0.1); sleeve.rotation.z = -0.35; hand.add(sleeve);
  const wrist = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.15), skin); wrist.position.set(0.12, -0.03, 0.02); hand.add(wrist);

  /* THE BOTTLE, for a shot: tipped over the glass while you hold */
  const bottleG = new THREE.Group(); scene.add(bottleG);
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.62, 14), new THREE.MeshStandardMaterial({ color: 0x8a4a1a, roughness: 0.15, transparent: true, opacity: 0.85 }));
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.22, 10), bottle.material); neck.position.y = 0.42;
  const pourer = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.03, 0.12, 8), chrome); pourer.position.y = 0.58;
  const bl = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.22), new THREE.MeshStandardMaterial({ color: 0xf0e4c8, roughness: 0.8 })); bl.position.set(0, 0, 0.142);
  bottle.add(neck, pourer, bl); bottleG.add(bottle);

  /* THE SODA GUN, for the mixer: a chrome head on a black hose, held over the glass */
  const gunG = new THREE.Group(); scene.add(gunG);
  const hoseMat = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.6 });
  const hose = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.6, 8), hoseMat); hose.position.set(-0.2, 0.85, -0.25); hose.rotation.set(-0.35, 0, 0.3); gunG.add(hose);
  const gun = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 0.14), chrome); gunG.add(gun);
  const gunTip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.1, 8), chrome); gunTip.position.y = -0.2; gunG.add(gunTip);
  const buttons = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.02), new THREE.MeshStandardMaterial({ color: 0x2a2a2a })); buttons.position.set(0, 0.05, 0.08); gunG.add(buttons);

  /* THE GLASS, the drink in it, its head, the stream, the band */
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.22, side: THREE.DoubleSide, clearcoat: 1 });
  const liquidMat = new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.2, transparent: true, opacity: 0.9, emissive: 0x3a2400, emissiveIntensity: 0.25 });
  const foamMat = new THREE.MeshStandardMaterial({ color: 0xfff8e8, roughness: 0.9 });
  const streamMat = new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.2, transparent: true, opacity: 0.85 });
  const glassG = new THREE.Group(); scene.add(glassG);
  const shape = { pint: { h: 0.95, r0: 0.2, r1: 0.27 }, shot: { h: 0.42, r0: 0.14, r1: 0.17 }, highball: { h: 1.0, r0: 0.19, r1: 0.21 } };
  const iceMat = new THREE.MeshPhysicalMaterial({ color: 0xeef8ff, roughness: 0.1, transparent: true, opacity: 0.55, clearcoat: 1 });
  let mixed = false, ice = [];
  let cur = null, glassMesh = null, liquid = null, foam = null, rings = [], spill = null;
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 1, 8), streamMat); scene.add(stream);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x5fd38a }), overMat = new THREE.MeshBasicMaterial({ color: 0xff5a5a, transparent: true, opacity: 0.6 });
  function makeGlass(kind) {
    while (glassG.children.length) glassG.remove(glassG.children[0]);
    const s = shape[kind];
    glassMesh = new THREE.Mesh(new THREE.CylinderGeometry(s.r1, s.r0, s.h, 24, 1, true), glassMat); glassMesh.position.y = s.h / 2;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(s.r0, s.r0, 0.04, 24), glassMat); base.position.y = 0.02;
    liquid = new THREE.Mesh(new THREE.CylinderGeometry(s.r1 * 0.96, s.r0 * 0.96, 1, 24), liquidMat);
    foam = new THREE.Mesh(new THREE.CylinderGeometry(s.r1 * 0.97, s.r1 * 0.95, 1, 24), foamMat);
    glassG.add(glassMesh, base, liquid, foam);
    ice = [];
    if (kind === 'highball') for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), iceMat); c.position.set(Math.sin(i * 2.3) * 0.07, 0.15 + i * 0.17, Math.cos(i * 2.3) * 0.07); c.rotation.set(i, i * 0.7, 0); glassG.add(c); ice.push(c); }
    rings = [];
    const fillTop = s.h * 0.92;
    for (const [f, m] of [[cfg.pour.good, ringMat], [cfg.pour.full, ringMat], [cfg.pour.over, overMat]]) {
      const y = 0.04 + f / cfg.pour.over * (fillTop - 0.04) * (cfg.pour.over / 1.02);
      const r = s.r0 + (s.r1 - s.r0) * (y / s.h) + 0.012;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 6, 40), m); ring.rotation.x = Math.PI / 2; ring.position.y = Math.min(s.h - 0.01, y); glassG.add(ring); rings.push(ring);
    }
    spill = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshStandardMaterial({ color: 0xf2c14e, transparent: true, opacity: 0.55, roughness: 0.1 }));
    spill.rotation.x = -Math.PI / 2; spill.position.y = 0.045; spill.scale.setScalar(0.001); glassG.add(spill);
  }
  /* the height the drink stands at for a fill: the rings sit at the same mapping */
  const levelOf = (s, f) => 0.04 + Math.min(f, cfg.pour.over) / cfg.pour.over * (s.h * 0.92 - 0.04) * (cfg.pour.over / 1.02);

  function setStation(drink, barTopCol) {
    const D = cfg.drinks[drink], kind = D.kind === 'shot' ? 'shot' : D.kind === 'mixed' ? 'highball' : 'pint';
    mixed = D.kind === 'mixed';
    if (cur !== drink) {
      makeGlass(kind); cur = drink;
      liquidMat.color.set(D.color); streamMat.color.set(D.color); spill.material.color.set(D.color);
      handleMat.color.set(D.color);
      const g = labelCan.getContext('2d'); g.clearRect(0, 0, 64, 256); g.fillStyle = '#1a110e'; g.fillRect(4, 4, 56, 248);
      g.save(); g.translate(32, 128); g.rotate(-Math.PI / 2); g.fillStyle = '#fff3df'; g.font = '900 34px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(D.name.toUpperCase(), 0, 0); g.restore();
      labelTex.needsUpdate = true;
    }
    /* the bar top in its style: [colour, metal]; metal is kept soft, there is nothing up close for it to reflect */
    if (barTopCol != null) { topMat.color.setHex(barTopCol[0]).multiplyScalar(0.75); topMat.metalness = barTopCol[1] * 0.35; topMat.roughness = 0.5 - barTopCol[1] * 0.15; }
    const shot = kind !== 'pint';
    tap.visible = !shot; bottleG.visible = shot; gunG.visible = false;
    if (mixed) bottle.material.color.set(D.liquor);
    else bottle.material.color.set(0x8a4a1a);
    glassG.position.set(shot ? 0.05 : 0, 0.04, shot ? 0.15 : -0.1);
  }

  /* fill: the sim's; pouring: held; t: seconds; result: the fill it ended on, while the result shows */
  const colA = new THREE.Color(), colB = new THREE.Color();
  function update(fill, pouring, t, endFill, stage, f0) {
    const D = cur ? cfg.drinks[cur] : null;
    const s = !D ? shape.pint : D.kind === 'shot' ? shape.shot : D.kind === 'mixed' ? shape.highball : shape.pint;
    const f = endFill != null ? endFill : fill;
    const beer = D && D.kind === 'beer';
    let lv = levelOf(s, f);
    if (mixed) {
      /* the liquor fills the bottom third; the mixer takes it to the top. The rings follow the stage. */
      const usable = s.h * 0.92 - 0.04, part = (k) => Math.min(k, cfg.pour.over) / cfg.pour.over * (cfg.pour.over / 1.02);
      const done = stage || endFill != null, base = 0.04 + (done ? part(stage ? f0 : f) * usable * 0.3 : 0);
      lv = done ? base + part(endFill != null ? f : fill) * usable * 0.7 : 0.04 + part(f) * usable * 0.3;
      if (endFill != null) lv = 0.04 + part(f0) * usable * 0.3 + part(endFill) * usable * 0.7;
      const span = done ? usable * 0.7 : usable * 0.3, from = done ? base : 0.04;
      [cfg.pour.good, cfg.pour.full, cfg.pour.over].forEach((k, i) => { if (rings[i]) rings[i].position.y = Math.min(s.h - 0.01, from + part(k) * span); });
      colA.set(D.liquor); colB.set(D.color);
      liquidMat.color.copy(colA).lerp(colB, done ? Math.min(1, (endFill != null ? 1 : fill) * 1.1) : 0);
      streamMat.color.set(done ? D.color : D.liquor);
      gunG.visible = !!done; bottleG.visible = !done;
      if (done) {
        gunG.position.set(glassG.position.x + 0.02, 1.25 + (pouring ? -0.04 : 0), glassG.position.z);
        hand.position.set(gunG.position.x + 0.12, gunG.position.y + 0.05, gunG.position.z + 0.1); hand.rotation.set(0, 0, 0.3);
      }
    }
    /* beer is half foam while it pours, settling to a finger of head */
    const head = beer ? Math.min(0.12, f * 0.16) + (pouring ? 0.03 : 0) : 0;
    const body = Math.max(0.001, lv - head - 0.04);
    liquid.scale.y = body; liquid.position.y = 0.04 + body / 2;
    foam.visible = beer && f > 0.05; foam.scale.y = Math.max(0.001, head); foam.position.y = 0.04 + body + head / 2;
    const over = Math.max(0, f - cfg.pour.full);
    spill.scale.setScalar(over > 0 ? 0.3 + over * 2.5 : 0.001);
    /* the tap handle pulls toward you while you hold, and your hand goes with it */
    const pull = pouring ? 0.55 : 0;
    pivot.rotation.x += (pull - pivot.rotation.x) * 0.35;
    const hp = new THREE.Vector3(0.1, 0.5, 0.02); pivot.localToWorld(hp);
    hand.position.copy(hp); hand.rotation.set(pivot.rotation.x, 0, 0);
    /* the stream from the nozzle (or the bottle's pourer) down to the surface */
    if (bottleG.visible) {
      const tip = pouring ? 1.9 : 0.7;
      if (mixed) { bottleG.position.set(-0.35, 1.25, 0.15); }
      bottle.rotation.z += (tip - bottle.rotation.z) * 0.25;
      if (!mixed) bottleG.position.set(-0.35, 0.95, 0.1);
      hand.position.set(bottleG.position.x - 0.2, bottleG.position.y, 0.2); hand.rotation.set(0, 0, bottle.rotation.z - 0.6);
    }
    stream.visible = pouring && f < cfg.pour.over;
    if (stream.visible) {
      const fromY = gunG.visible ? gunG.position.y - 0.25 : bottleG.visible ? bottleG.position.y - 0.07 : 1.27, toY = glassG.position.y + lv;
      const x = glassG.position.x + (bottleG.visible ? -0.04 : 0), z = glassG.position.z;
      stream.scale.y = Math.max(0.01, fromY - toY); stream.position.set(x + Math.sin(t * 40) * 0.004, (fromY + toY) / 2, z);
    }
    rings.forEach((r, i) => { r.material.opacity = 1; r.scale.setScalar(i < 2 && f >= cfg.pour.good && f <= cfg.pour.full ? 1.06 : 1); });
    ringMat.color.set(f >= cfg.pour.good && f <= cfg.pour.full ? 0xb8ffcf : 0x5fd38a);
    camera.position.x = Math.sin(t * 0.7) * 0.02; camera.position.y = camY + Math.sin(t * 1.1) * 0.01;
    camera.lookAt(glassG.position.x * 0.5, 0.82, glassG.position.z - 0.2);
  }
  let camY = 2.05;
  function resize(aspect) {
    camera.aspect = aspect;
    /* the glass, the tap and your hand in frame: a tall phone stands further back */
    camera.fov = aspect < 0.8 ? 50 : 36;
    camera.position.z = aspect < 0.8 ? 3.5 : 2.9; camY = aspect < 0.8 ? 2.25 : 2.0;
    camera.updateProjectionMatrix();
  }
  return { scene, camera, setStation, update, resize };
}
