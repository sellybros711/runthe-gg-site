/* Run The Pub: the low sun, coming in.
 *
 * In play you look down into a room with its front wall left out, so a low sun would light every plank the same. Here it
 * comes in the way it does in a real pub: through the shopfront. `front.js` says where the door and the panes are, and
 * every lit surface asks one question of the sun light the scene already has: does the line from here to the sun pass
 * through an opening? So the panes lie across the floor in gold, climb over the bar and the tables, light whoever walks
 * through them, stretch as the sun goes down and are gone by dark.
 *
 * WHAT IT COSTS. No light, no shadow map and no picture. The question is a few multiplies in the shader every lit
 * material already runs (`patchSun` adds it to three.js's own light loop once, before any material is made), and a
 * strength of 0 skips it, so the home, the after hours room and a night after dark pay nothing for it. Three things are
 * drawn, one draw call each: the soft shade under everything that stands on the floor (all night), and the beams and the
 * dust in them (only while the sun is up).
 *
 * Everything here is in metres outside the world's scaled group: X = x - 4, Z = 7 - y, and a height is times K. */
import * as THREE from '/assets/vendor/three-0.180.0/three.module.min.js';
import { K } from './room.js?v=40';

const MAX_HOLES = 10, FRONT = 7;   // the front wall stands at Z = 7
/* Shared by every material. They are typed arrays on purpose: three.js copies a vector or a list for each material but
   hands a typed array on as it is, so one write here reaches them all. */
const uSun = new Float32Array(4);     // strength, what still reaches a spot no pane lights, how far west the sun stands, how high
const uRoom = new Float32Array(4);    // the east wall, the bar's east face, its two ends
const uTop = new Float32Array(4);     // the bar top's height, the panes' transom, how many openings, nothing
const uHoles = new Float32Array(MAX_HOLES * 4);
const shared = () => ({ uSun: { value: uSun }, uRoom: { value: uRoom }, uTop: { value: uTop }, uHoles: { value: uHoles } });

/* how much sun reaches a spot, 0 to 1 */
const GLSL = `
uniform vec4 uSun; uniform vec4 uRoom; uniform vec4 uTop; uniform vec4 uHoles[${MAX_HOLES}];
float sunSpan(float v, float a, float b, float s) { return smoothstep(a - s, a + s, v) * (1.0 - smoothstep(b - s, b + s, v)); }
float sunIn(vec3 p) {
  float dz = ${FRONT.toFixed(1)} - p.z;
  if (dz <= 0.0) return 0.4;                                  /* out on the pavement, which is painted and not lit: people there match it */
  vec2 q = vec2(p.x - uSun.z * dz, p.y + uSun.w * dz);        /* where the line to the sun crosses the front wall */
  float s = 0.012 + 0.014 * dz, open = 0.0;
  if (p.x > uRoom.x) return 0.8 * smoothstep(uRoom.x - s, uRoom.x + s, q.x);   /* the patio: open to the street, and in the pub's own shade past that */
  for (int i = 0; i < ${MAX_HOLES}; i++) {
    if (float(i) >= uTop.z) break;
    vec4 h = uHoles[i]; float n = floor(h.w * 0.1); h.w -= n * 10.0;   /* the top carries how many lights the bars make */
    float o = sunSpan(q.x, h.x, h.y, s) * sunSpan(q.y, h.z, h.w, s);
    if (n > 0.5) {                                           /* a pane has glazing bars and a transom, the door has none */
      float w = (h.y - h.x) / n, u = abs(fract((q.x - h.x) / w + 0.5) - 0.5) * w;
      float bar = 0.03 / (0.03 + s);
      o *= 1.0 - bar * (1.0 - smoothstep(0.02, 0.03 + s, u)) * step(w * 0.5, q.x - h.x) * step(w * 0.5, h.y - q.x);
      o *= 1.0 - bar * (1.0 - smoothstep(0.02, 0.03 + s, abs(q.y - uTop.y)));
    }
    open += o;
  }
  /* the bar stands in the way: past its east face, a spot whose line to the sun drops under the bar top is in its shade */
  float bx = p.x - uRoom.y;
  if (bx > 0.0 && uSun.z > 0.001) {
    float t = bx / uSun.z, bs = 0.02 + 0.02 * t;
    open *= 1.0 - (1.0 - smoothstep(uTop.x - bs, uTop.x + bs, p.y + uSun.w * t)) * sunSpan(p.z + t, uRoom.z, uRoom.w, bs);
  }
  return min(1.0, open);
}
`;

/* once, before the first material is made: the first directional light (`sun` in render.js) goes through the openings */
let patched = false;
export function patchSun() {
  if (patched) return; patched = true;
  const C = THREE.ShaderChunk, at = 'getDirectionalLightInfo( directionalLight, directLight );';
  if (!C.lights_fragment_begin.includes(at)) { console.warn('the sun could not be put in the shader'); return; }
  C.lights_pars_begin += GLSL;
  C.lights_fragment_begin = C.lights_fragment_begin.replace(at, at + `
    #if UNROLLED_LOOP_INDEX == 0
    if (uSun.x > 0.0) {
      /* a sun this low skims a floor and hardly lights it, so what faces up is given more: the gold lies on the planks */
      float up = max(0.0, dot(geometryNormal, viewMatrix[1].xyz));
      directLight.color *= mix(uSun.y, 1.0 + 3.0 * up, sunIn(cameraPosition - vViewPosition * mat3(viewMatrix)));
    }
    #endif`);
  for (const id of ['standard', 'physical', 'lambert', 'phong', 'toon']) Object.assign(THREE.ShaderLib[id].uniforms, shared());
}

/* THE SHADE ON THE FLOOR. A flat piece lies under everyone and everything with legs: a soft dark round where it meets the
   floor, all night, and in the sun a long shadow away from it. The long one is only drawn where the sun gets in, by the
   same sum, so it never darkens a floor that is already in shade. `kind` 0 is the round, 1 the long one, 2 a straight run
   (the foot of a wall or of the bar), dark along one edge. Out on the street 3 is the round and 4 the long one: nothing
   stands between the sun and the pavement there, so trees and people throw theirs whole. */
const MAX_SHADE = 320;
export function createSunlight(scene) {
  const quad = new THREE.PlaneGeometry(1, 1); quad.rotateX(-Math.PI / 2);
  const geo = new THREE.InstancedBufferGeometry(); geo.index = quad.index; geo.setAttribute('position', quad.attributes.position);
  const aAt = new THREE.InstancedBufferAttribute(new Float32Array(MAX_SHADE * 4), 4), aHow = new THREE.InstancedBufferAttribute(new Float32Array(MAX_SHADE * 4), 4);
  aAt.setUsage(THREE.DynamicDrawUsage); aHow.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aAt', aAt); geo.setAttribute('aHow', aHow); geo.instanceCount = 0;
  const box = new THREE.Vector4();   // the floor a shadow may lie on
  const shadeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { ...shared(), uBox: { value: box }, uTint: { value: new THREE.Color(0x0c0812) } },
    vertexShader: `attribute vec4 aAt; attribute vec4 aHow; varying vec2 vP; varying vec3 vW; varying vec4 vHow; uniform vec4 uSun;
      void main() {
        /* aAt: x, z, half width, half depth (a long one: how tall it is). aHow: kind, how dark, which edge (a run), nothing */
        vec2 c = position.xz * 2.0, p; vHow = aHow;
        if (aHow.x == 1.0 || aHow.x == 4.0) {
          vec2 away = normalize(vec2(uSun.z, -1.0)), side = vec2(-away.y, away.x); float l = min(8.0, aAt.w / max(0.05, uSun.w));
          float u = c.y * 0.5 + 0.5; p = away * (u * l - aAt.z * 0.5) + side * c.x * aAt.z * (1.0 + u * 0.7); vP = vec2(c.x, u);
        } else { p = c * aAt.zw; vP = c; }
        vW = vec3(aAt.x + p.x, aHow.x > 2.5 ? -0.02 : 0.012, aAt.y + p.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
      }`,
    fragmentShader: `varying vec2 vP; varying vec3 vW; varying vec4 vHow; uniform vec4 uBox; uniform vec3 uTint; ${GLSL}
      void main() {
        bool inside = vW.x > uBox.x && vW.x < uBox.y && vW.z > uBox.z && vW.z < uBox.w, outdoors = vHow.x > 2.5;
        if (inside == outdoors) discard;                       /* a shadow stops at the pub's own walls */
        float a;
        if (vHow.x < 0.5 || (vHow.x > 2.5 && vHow.x < 3.5)) { float r = 1.0 - min(1.0, length(vP)); a = r * r * (3.0 - 2.0 * r); }
        else if (vHow.x < 1.5 || vHow.x > 3.5) { if (uSun.x <= 0.0) discard; a = (1.0 - smoothstep(0.35, 1.0, abs(vP.x))) * smoothstep(0.0, 0.06, vP.y) * (1.0 - smoothstep(0.35, 1.0, vP.y)) * (outdoors ? 1.0 : sunIn(vW)) * min(1.0, uSun.x * 1.6); }
        else { float e = vHow.z < 0.5 ? vP.x : vHow.z < 1.5 ? -vP.x : vHow.z < 2.5 ? vP.y : -vP.y; e = e * 0.5 + 0.5; a = e * e; }
        gl_FragColor = vec4(uTint, a * vHow.y);
      }` });
  const shade = new THREE.Mesh(geo, shadeMat); shade.frustumCulled = false; shade.renderOrder = -2; scene.add(shade);
  let n = 0, plain = false;
  const put = (x, z, w, d, kind, dark, edge) => {
    if (n >= MAX_SHADE) return;
    aAt.array.set([x, z, w, d], n * 4); aHow.array.set([kind, dark, edge || 0, 0], n * 4); n++;
  };

  /* THE BEAMS: a few thin sheets leaning in from every pane, brightest at the glass. They are laid out in the shader, so
     they lean lower as the sun does. */
  const MOTES = 150, beams = new THREE.Group(); beams.visible = false; scene.add(beams);
  const beamU = { ...shared(), uGlow: { value: new THREE.Color(1, 0.7, 0.4) }, uTime: { value: 0 } };
  const beamGeo = new THREE.BufferGeometry();
  const beamMesh = new THREE.Mesh(beamGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: beamU,
    vertexShader: `uniform vec4 uSun; varying vec3 vB; varying float vS; attribute float aS;
      void main() {
        /* position: x along the wall, the height at the glass, 0 at the glass and 1 where it lands */
        float run = position.y / max(0.05, uSun.w); run = min(run, 13.6);
        float d = position.z * run; vB = vec3(position.z, position.y, d); vS = aS;
        gl_Position = projectionMatrix * viewMatrix * vec4(position.x + uSun.z * d, position.y - uSun.w * d, ${FRONT.toFixed(1)} - d, 1.0);
      }`,
    fragmentShader: `varying vec3 vB; varying float vS; uniform vec3 uGlow; uniform float uTime; uniform vec4 uSun;
      void main() {
        float drift = 0.82 + 0.18 * sin(vB.z * 1.7 + vS * 5.0 - uTime * 0.35);
        float a = exp(-vB.z * 0.34) * smoothstep(0.0, 0.25, vB.z) * (1.0 - smoothstep(0.7, 1.0, vB.x)) * drift;
        gl_FragColor = vec4(uGlow * a * uSun.x, 1.0);
      }` }));
  beamMesh.frustumCulled = false; beamMesh.renderOrder = 5; beams.add(beamMesh);
  /* DUST in the light: motes that wander, and show only where the sun is */
  const moteGeo = new THREE.BufferGeometry(), mp = new Float32Array(MOTES * 3); { let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < MOTES * 3; i++) mp[i] = r(); }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const moteU = { ...shared(), uGlow: beamU.uGlow, uTime: beamU.uTime, uPx: { value: 2 }, uWide: { value: 8 } };
  const motes = new THREE.Points(moteGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: moteU,
    vertexShader: `uniform float uTime; uniform float uPx; uniform float uWide; varying float vA; ${GLSL}
      void main() {
        vec3 r = position; float t = uTime * (0.012 + 0.02 * r.y);
        vec3 p = vec3(-4.0 + uWide * fract(r.x + t * 0.35), 0.15 + 1.75 * fract(r.y + t * 0.5), 6.8 - 8.5 * r.z * r.z + 0.25 * sin(uTime * 0.3 + r.x * 40.0));
        vA = sunIn(p) * uSun.x * (0.45 + 0.55 * sin(uTime * (0.7 + r.z) + r.x * 60.0)) * smoothstep(0.0, 0.08, fract(r.y + t * 0.5)) * smoothstep(1.0, 0.92, fract(r.y + t * 0.5));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); gl_PointSize = uPx * (1.0 + step(0.75, r.z));
      }`,
    fragmentShader: 'varying float vA; uniform vec3 uGlow; void main() { if (vA < 0.02) discard; gl_FragColor = vec4(uGlow * vA * 7.0, 1.0); }' }));
  motes.frustumCulled = false; motes.renderOrder = 6; beams.add(motes);

  /* a new room: where the sun gets in, where the bar stands, what the sheets hang from */
  function setRoom(map, holes) {
    const X = (x) => x - 4, Z = (y) => 7 - y, hs = holes.slice(0, MAX_HOLES), cn = map.counter;
    uHoles.fill(0); hs.forEach(([a, b, h0, h1, n], i) => uHoles.set([X(a), X(b), h0 * K, h1 * K + n * 10], i * 4));
    uRoom.set([X(map.w + 0.2), X(cn.x1), Z(cn.y1), Z(cn.y0)]); uTop.set([1.1 * K, 2.34 * K, hs.length, 0]);
    box.set(X(-0.15), X(map.patio ? map.patioBox.x1 : map.w + 0.15), Z(14.15), Z(-0.1)); moteU.uWide.value = map.w;
    const p = [], sh = [];
    hs.forEach(([a, b, h0, h1], i) => {
      const n = Math.max(3, Math.round((b - a) / 0.26));
      for (let k = 0; k < n; k++) {
        const x = X(a + (b - a) * (k + 0.5) / n), lo = Math.max(0.02, h0) * K, hi = h1 * K;
        for (const [y, z] of [[lo, 0], [hi, 0], [hi, 1], [lo, 0], [hi, 1], [lo, 1]]) { p.push(x, y, z); sh.push(i * 1.7 + k * 0.4); }
      }
    });
    beamGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); beamGeo.setAttribute('aS', new THREE.Float32BufferAttribute(sh, 1));
  }

  return {
    setRoom, begin() { n = 0; }, count: () => n, strength: () => uSun[0],
    /* the round under something, and its long shadow: `r` is how wide it is, `h` how tall, in metres */
    stand(x, y, r, h, dark = 1) { put(x - 4, 7 - y, r * 1.55, r * 1.55, 0, 0.42 * dark); if (uSun[0] > 0 && h) put(x - 4, 7 - y, r, h, 1, 0.62); },
    /* the same for what stands on the street: a tree, someone walking by, a car */
    street(x, y, w, d, h, r) { put(x - 4, 7 - y, w, d, 3, 0.5); if (uSun[0] > 0 && h) put(x - 4, 7 - y, r || w * 0.6, h, 4, 0.5); },
    /* a dark run along the floor from [x0, y0] to [x1, y1]; `edge` is the side it is darkest on: 'e', 'w', 's', 'n' */
    run(x0, x1, y0, y1, edge, dark) { put((x0 + x1) / 2 - 4, 7 - (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, 2, dark, { e: 0, w: 1, s: 2, n: 3 }[edge]); },
    end() { geo.instanceCount = n; aAt.needsUpdate = aHow.needsUpdate = true; },
    /* where the sun stands: `strength` 0 to 1, `low` 0 (as the bar opens) to 1 (going down) */
    sun(strength, low, leak, glow, time, px) {
      uSun[0] = strength; uSun[1] = leak; uSun[2] = 0.14 + 0.26 * low; uSun[3] = 0.33 - 0.22 * low;
      beams.visible = !plain && strength > 0.01; beamU.uGlow.value.setRGB(glow[0], glow[1], glow[2]).multiplyScalar(0.11); beamU.uTime.value = time; moteU.uPx.value = px;
    },
    /* only the room asks where the sun gets in. The pour's close-up, the portraits and the street view never do. */
    /* a phone that cannot keep up: the light on the floor stays, the beams and the dust go */
    lite() { plain = true; beams.visible = false; },
    off() { uSun[0] = 0; beams.visible = false; }, show(on) { shade.visible = on; if (!on) beams.visible = false; },
  };
}
