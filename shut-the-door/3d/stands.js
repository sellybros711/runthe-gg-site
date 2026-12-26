/* Behind home plate: the padded backstop wall, the net, and the seats rising behind it, with fans in them.
 *
 * Only a narrow wedge behind the plate is ever in the pitcher's view, so the stands are an arc of
 * about 50 degrees. The seats were empty until 2026-10-31 (an earlier reference showed empty seats
 * reading as real where a repeated crowd did not); the owner then asked for a crowd. So the crowd is
 * never one figure repeated: crowd.js gives every fan his own figure, shirt, skin and hair from a hash,
 * a seat in about seven is empty, and seen down the pitcher's long lens the fans are drawn a little
 * soft (the atlas a mip coarser), as a real long lens holds the hitter sharp and the stands behind not.
 */
import * as THREE from 'three';
import { FT } from './units.js?v=1';
import { BACKSTOP_FT } from './field.js?v=31';
import { assetUrl } from './load.js?v=12';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildCrowd } from './crowd.js?v=17';
import { GFX, NOISE_GLSL } from './gfx.js?v=5';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function buildStands(scene, tex, renderer) {
  const R0 = BACKSTOP_FT * FT;
  const A = THREE.MathUtils.degToRad(34);          // half the arc
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const group = new THREE.Group();
  scene.add(group);

  // ---- the wall: dark padding, 5 ft, with seams and a light cap
  const padC = tex.load(assetUrl('tex/pad_color.webp')); padC.colorSpace = THREE.SRGBColorSpace;
  const padN = tex.load(assetUrl('tex/pad_normal.webp'));
  for (const t of [padC, padN]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 1.5); t.anisotropy = aniso; }
  const wallH = 5 * FT;
  const wallGeo = new THREE.CylinderGeometry(R0, R0, wallH, 96, 1, true, Math.PI - A * 1.6, A * 3.2);
  const seams = document.createElement('canvas'); seams.width = 1024; seams.height = 8;
  const sx = seams.getContext('2d'); sx.fillStyle = '#fff'; sx.fillRect(0, 0, 1024, 8);
  sx.fillStyle = '#7a7a7a'; for (let i = 0; i < 1024; i += 1024 / 64) sx.fillRect(i, 0, 2, 8);
  const seamT = new THREE.CanvasTexture(seams);
  const wall = new THREE.Mesh(wallGeo, new THREE.MeshStandardMaterial({ map: padC, normalMap: padN, roughness: 0.5, side: THREE.BackSide, aoMap: null, lightMap: null, color: new THREE.Color(3.0, 3.5, 4.4) }));
  wall.material.onBeforeCompile = (sh) => {
    sh.uniforms.seams = { value: seamT };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D seams; float gfxPanel;\n${NOISE_GLSL}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        diffuseColor.rgb *= texture2D(seams, vec2(vMapUv.x / 40.0, 0.5)).rgb;
        // each panel is a cushion: it rolls into its seams (darker there, and the normal turns below), is
        // scuffed low where balls and cleats meet it, and stands in its own shade at the dirt
        gfxPanel = fract(vMapUv.x / 40.0 * 64.0) - 0.5;
        float gfxUp = vMapUv.y / 1.5;
        diffuseColor.rgb *= (1.0 - 0.35 * smoothstep(0.38, 0.5, abs(gfxPanel))) * mix(0.72, 1.0, smoothstep(0.0, 0.3, gfxUp)) * (1.0 - 0.3 * smoothstep(0.9, 1.0, gfxUp));
        diffuseColor.rgb *= 0.9 + 0.2 * gNoise(vec2(vMapUv.x * 9.0, gfxUp * 5.0));
        // the pad's cover: a sewn seam across its middle, a row of stitches down each edge, and pale scuffs
        // low on it where balls and spikes have met it
        diffuseColor.rgb *= 1.0 - 0.32 * (1.0 - smoothstep(0.0, 0.01, abs(gfxUp - 0.52)));
        float gfxStitch = (1.0 - smoothstep(0.0, 0.012, abs(abs(gfxPanel) - 0.44))) * step(0.5, fract(gfxUp * 70.0));
        diffuseColor.rgb += vec3(0.05, 0.055, 0.06) * gfxStitch;
        float gfxScuff = smoothstep(0.72, 0.95, gNoise(vec2(vMapUv.x * 55.0, gfxUp * 7.0))) * (1.0 - smoothstep(0.1, 0.5, gfxUp));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.5 + 0.02, gfxScuff * 0.5);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + normalize(cross(vec3(0.0, 1.0, 0.0), normal)) * sign(gfxPanel) * smoothstep(0.3, 0.5, abs(gfxPanel)) * 0.55);`);
  };
  wall.position.y = wallH / 2;
  wall.receiveShadow = true;
  group.add(wall);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(R0 + 0.12, R0 + 0.12, 0.08, 96, 1, true, Math.PI - A * 1.6, A * 3.2),
    new THREE.MeshStandardMaterial({ color: 0x9aa0a4, roughness: 0.7, side: THREE.DoubleSide }));
  cap.position.y = wallH + 0.04; group.add(cap);
  const capTop = new THREE.Mesh(new THREE.RingGeometry(R0, R0 + 0.3, 96, 1, Math.PI / 2 - A * 1.6, A * 3.2),
    new THREE.MeshStandardMaterial({ color: 0x8b9195, roughness: 0.8, side: THREE.DoubleSide }));
  capTop.rotation.x = -Math.PI / 2; capTop.position.y = wallH + 0.08; group.add(capTop);

  // ---- the net: barely there, as on television
  const netH = 32 * FT;
  const net = new THREE.Mesh(new THREE.CylinderGeometry(R0 + 0.2, R0 + 0.2, netH, 64, 1, true, Math.PI - A * 1.6, A * 3.2),
    new THREE.MeshBasicMaterial({ color: 0x101418, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, fog: true }));
  // (named: like its poles, the broadcast's high home camera looks out over it and hides it, inplay.js)
  net.name = 'backstopNet';
  net.position.y = wallH + netH / 2; group.add(net);
  for (const a of [-0.45, 0, 0.45]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, netH, 6), new THREE.MeshStandardMaterial({ color: 0x2a2f33, roughness: 0.5 }));
    // (named: the broadcast's high home camera looks out over the net, and hides them, inplay.js)
    pole.name = 'netPole';
    pole.position.set(Math.sin(a) * (R0 + 0.3), wallH + netH / 2, -Math.cos(a) * (R0 + 0.3));
    group.add(pole);
  }

  // ---- the seating bowl behind the plate, for the pitcher's view (named: the broadcast hides it, as the
  // ballpark's own bowl closes the ring there, ballpark.js; inplay.js)
  const bowl = new THREE.Group();
  bowl.name = 'standsBowl';
  group.add(bowl);
  // ---- the seating bowl: concrete treads and risers, 34 rows
  const ROWS = 34, rowD = 0.86, rowH = 0.43, base = wallH + 0.1;
  const conc = tex.load(assetUrl('tex/concrete_color.webp')); conc.colorSpace = THREE.SRGBColorSpace;
  conc.wrapS = conc.wrapT = THREE.RepeatWrapping; conc.repeat.set(30, 1);
  const bowlMat = new THREE.MeshStandardMaterial({ map: conc, color: 0x6e7176, roughness: 0.9, side: THREE.DoubleSide });
  const seg = 72, a0 = Math.PI - A * 1.25, aL = A * 2.5;
  // every row's riser, tread and seat backs merged into two meshes: three draw calls, not a hundred
  const concG = [];
  for (let r = 0; r < ROWS; r++) {
    const rad = R0 + 0.6 + r * rowD, y = base + r * rowH;
    concG.push(new THREE.CylinderGeometry(rad, rad, rowH, seg, 1, true, a0, aL).translate(0, y - rowH / 2, 0));
    concG.push(new THREE.RingGeometry(rad, rad + rowD, seg, 1, Math.PI / 2 - aL / 2, aL).rotateX(-Math.PI / 2).translate(0, y, 0));
  }
  bowl.add(new THREE.Mesh(mergeGeometries(concG.map((g) => g.toNonIndexed())), bowlMat));
  // the suite level above the bowl: a dark glass band and a fascia
  const topY = base + ROWS * rowH, topR = R0 + 0.6 + ROWS * rowD;
  const fascia = new THREE.Mesh(new THREE.CylinderGeometry(topR, topR, 1.6, seg, 1, true, a0, aL), new THREE.MeshStandardMaterial({ color: 0x1b2633, roughness: 0.4 }));
  fascia.position.y = topY + 0.8; bowl.add(fascia);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(topR + 2, topR + 2, 4, seg, 1, true, a0, aL), new THREE.MeshStandardMaterial({ color: 0x223040, roughness: 0.08, metalness: 0.6 }));
  glass.position.y = topY + 3.6; bowl.add(glass);
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(topR + 3, topR + 26, 22, seg, 1, true, a0, aL), new THREE.MeshStandardMaterial({ color: 0x5b6470, roughness: 0.9 }));
  upper.position.y = topY + 5.6 + 11; bowl.add(upper);

  // ---- the seats: no crowd. A repeated crowd reads as fake far sooner than empty seats do, so the
  // rows are real seats (a pan and a back each), dark, one instanced mesh
  const seatGeo = mergeGeometries([
    new THREE.BoxGeometry(0.46, 0.05, 0.42).translate(0, 0.44, 0.02),
    new THREE.BoxGeometry(0.46, 0.44, 0.04).rotateX(-0.12).translate(0, 0.7, -0.2),
  ]);
  const chair = new THREE.MeshStandardMaterial({ color: 0x46505c, roughness: 0.4 });
  const r = rng(11);
  const seats = [];
  const seatW = 0.52;
  for (let row = 0; row < ROWS; row++) {
    const rad = R0 + 0.6 + row * rowD + 0.35, y = base + row * rowH;
    const n = Math.floor((aL * rad) / seatW);
    for (let i = 0; i < n; i++) {
      const a = -aL / 2 + (i + 0.5) * (aL / n);
      seats.push({ a, rad, y, shade: 0.85 + r() * 0.2 });
    }
  }
  const seatMesh = new THREE.InstancedMesh(seatGeo, chair, seats.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  seats.forEach((it, k) => {
    p.set(Math.sin(it.a) * it.rad, it.y, -Math.cos(it.a) * it.rad);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -it.a);
    seatMesh.setMatrixAt(k, m4.compose(p, q, one));
    seatMesh.setColorAt(k, new THREE.Color(it.shade, it.shade, it.shade));
  });
  seatMesh.receiveShadow = true;
  bowl.add(seatMesh);

  // ---- the fans: in about six seats in seven (their own stream, so the seats keep their shades)
  const rf = rng(41), fans = [];
  for (const it of seats) {
    if (rf() < 0.15) continue;
    const a = it.a + (rf() - 0.5) * 0.1 / it.rad, rr = it.rad + (rf() - 0.5) * 0.08;   // not quite in the middle of his seat
    fans.push({ x: Math.sin(a) * rr, y: it.y, z: -Math.cos(a) * rr, yaw: -a + (rf() - 0.5) * 0.3, s: 0.9 + rf() * 0.2 });
  }
  // (each fan a bent card with real depth, crowd.js: behind the plate they are large in the pitcher's view)
  bowl.add(buildCrowd(fans, { sectors: 1, blur: 1.5, lift: 0.02, depth: GFX.lite ? 0 : 0.1 }));
  group.userData.tick = () => {};
  return group;
}
