/* Run The Pub: glow and haze, in one draw call. (WHY.md) */
import * as THREE from './three.min.js?v=1';
import { isLite } from './look.js?v=36';

const MAX = 72;
export function createHalos(scene, map) {
  const quad = new THREE.PlaneGeometry(2, 2), geo = new THREE.InstancedBufferGeometry(); geo.index = quad.index; geo.setAttribute('position', quad.attributes.position); geo.instanceCount = 0;
  const A = {}; for (const [k, n] of [['aC', 3], ['aU', 3], ['aV', 3], ['aT', 4]]) { const a = A[k] = new THREE.InstancedBufferAttribute(new Float32Array(MAX * n), n); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, a); }
  const uT = { value: 0 }, mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT },
    vertexShader: 'attribute vec3 aC, aU, aV; attribute vec4 aT; varying vec2 vQ; varying vec4 vT; void main() { vQ = position.xy; vT = aT; gl_Position = projectionMatrix * viewMatrix * vec4(aC + aU * position.x + aV * position.y, 1.0); }',
    fragmentShader: `varying vec2 vQ; varying vec4 vT; uniform float uT;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main() {
        float a, r = 1.0 - min(1.0, length(vQ));
        if (vT.w < -0.5) a = 0.5 * r * r;   /* what a sign throws on its wall */
        else if (vT.w < 0.5) a = 0.55 * r * r + 0.45 * r * r * r * r * r;                /* a lamp */
        else { float y = 0.5 - 0.5 * vQ.y, w = 0.16 + 0.84 * y; a = pow(max(0.0, 1.0 - abs(vQ.x) / w), 1.4) * exp(-y * 2.2) * (1.0 - smoothstep(0.6, 1.0, y)) * smoothstep(0.0, 0.06, y) * (0.8 + 0.4 * n(vec2(vQ.x * 2.0, y * 3.0 - uT * 0.08))); }   /* what hangs in the air under it */
        gl_FragColor = vec4(vT.rgb * a, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.name = 'halos'; scene.add(mesh);
  let list = [], n = 0, plain = isLite(); const p = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3(), R = new THREE.Vector3(), Up = new THREE.Vector3(), C = new THREE.Vector3();
  const add = (c, u, v, r, g, b, kind) => { if (n >= MAX) return; A.aC.setXYZ(n, c.x, c.y, c.z); A.aU.setXYZ(n, u.x, u.y, u.z); A.aV.setXYZ(n, v.x, v.y, v.z); A.aT.setXYZW(n, r, g, b, kind); n++; };
  const seen = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  return {
    lite() { plain = true; },
    /* something was built: every glow there is now */
    gather() { list = []; scene.traverse(o => { if (o.isSprite && o.material.map === map && o.material.blending === THREE.AdditiveBlending) { o.layers.set(9); list.push(o); } }); },
    /* `air` is how thick the air is, 0 to 1. `lamps` hang at [x, y, z, how bright] */
    draw(camera, time, air, lamps) {
      n = 0; uT.value = time; R.setFromMatrixColumn(camera.matrixWorld, 0); Up.setFromMatrixColumn(camera.matrixWorld, 1); C.setFromMatrixColumn(camera.matrixWorld, 2);
      for (const o of list) {
        const m = o.material, a = m.opacity; if (a < 0.004 || !seen(o)) continue;
        o.updateWorldMatrix(true, false); p.setFromMatrixPosition(o.matrixWorld); const s = o.matrixWorld.getMaxScaleOnAxis() / Math.max(o.scale.x, o.scale.y), w = o.scale.x * s / 2, h = o.scale.y * s / 2, on = o.userData.on;
        if (on === 'n') { U.set(w, 0, 0); V.set(0, h, 0); } else if (on === 'w') { U.set(0, 0, w); V.set(0, h, 0); } else { U.copy(R).multiplyScalar(w); V.copy(Up).multiplyScalar(h); p.addScaledVector(C, h * 0.2); }
        add(p, U, V, m.color.r * a, m.color.g * a, m.color.b * a, on ? -1 : 0);
      }
      if (!plain && air > 0.01) {
        for (const [x, y, z, k] of lamps) { U.copy(R).setY(0).normalize().multiplyScalar(1.15); V.set(0, 0.98, 0); p.set(x, y - 0.98, z); const q = 0.27 * air * k; add(p, U, V, q, q * 0.62, q * 0.3, 1); }
      }
      geo.instanceCount = n; mesh.visible = n > 0; for (const k in A) A[k].needsUpdate = true;
    },
  };
}
